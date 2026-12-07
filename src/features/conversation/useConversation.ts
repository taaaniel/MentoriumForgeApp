import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppServices } from '@/app-services';
import { errorMessage, type Agent, type Conversation, type Message } from '@/domain';

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'ready'; readonly conversation: Conversation; readonly agent: Agent | null };

function localMessage(conversationId: string, role: Message['role'], content: string, status: Message['status']): Message {
  return {
    id: `local-${role}-${status}`,
    conversationId,
    role,
    content,
    status,
    error: null,
    userComment: null,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Chat view-model. Messages are persisted by ConversationService before/while
 * the LLM runs; the UI shows the user's text and a pending reply optimistically
 * and then reloads the stored transcript (source of truth).
 */
export function useConversation(conversationId: string) {
  const services = useAppServices();
  const { repos, conversations, notifyDataChanged } = services;
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [messages, setMessages] = useState<readonly Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reloadMessages = useCallback(async () => {
    const stored = await repos.messages.listByConversation(conversationId);
    if (mounted.current) setMessages(stored);
  }, [conversationId, repos]);

  const fetchChat = useCallback(async (): Promise<{ state: LoadState; messages: readonly Message[] }> => {
    try {
      const conversation = await repos.conversations.get(conversationId);
      if (!conversation) throw new Error('Rozmowa nie istnieje.');
      const agent = await repos.agents.get(conversation.agentId);
      let stored: readonly Message[] | null = null;
      if (conversation.status === 'active') {
        // Repairs replies left 'pending' by a killed app.
        const resumed = await conversations.resumeActive(conversation.agentId);
        if (resumed && resumed.conversation.id === conversationId) stored = resumed.messages;
      }
      stored ??= await repos.messages.listByConversation(conversationId);
      return { state: { status: 'ready', conversation, agent }, messages: stored };
    } catch (error) {
      return { state: { status: 'error', message: errorMessage(error) }, messages: [] };
    }
  }, [conversationId, conversations, repos]);

  const apply = useCallback((result: { state: LoadState; messages: readonly Message[] }) => {
    if (!mounted.current) return;
    setMessages(result.messages);
    setState(result.state);
  }, []);

  useEffect(() => {
    fetchChat().then(apply, () => undefined);
  }, [apply, fetchChat]);

  /** Resolves false when the text was not stored (the caller restores the draft). */
  const send = useCallback(
    async (text: string): Promise<boolean> => {
      const content = text.trim();
      if (!content || busy) return false;
      setBusy(true);
      setActionError(null);
      setMessages((prev) => [
        ...prev,
        localMessage(conversationId, 'user', content, 'complete'),
        localMessage(conversationId, 'assistant', '', 'pending'),
      ]);
      let stored = true;
      try {
        await conversations.sendUserMessage(conversationId, content);
      } catch (error) {
        stored = false;
        if (mounted.current) setActionError(errorMessage(error));
      } finally {
        await reloadMessages();
        if (mounted.current) setBusy(false);
        notifyDataChanged();
      }
      return stored;
    },
    [busy, conversationId, conversations, notifyDataChanged, reloadMessages],
  );

  const retry = useCallback(
    async (messageId: string) => {
      if (busy) return;
      setBusy(true);
      setActionError(null);
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, status: 'pending', error: null, content: '' } : m)));
      try {
        await conversations.retry(conversationId, messageId);
      } catch (error) {
        if (mounted.current) setActionError(errorMessage(error));
      } finally {
        await reloadMessages();
        if (mounted.current) setBusy(false);
      }
    },
    [busy, conversationId, conversations, reloadMessages],
  );

  const cancel = useCallback(() => conversations.cancel(conversationId), [conversationId, conversations]);

  const setComment = useCallback(
    async (messageId: string, comment: string | null) => {
      try {
        await conversations.addComment({ conversationId, messageId }, comment);
        await reloadMessages();
      } catch (error) {
        setActionError(errorMessage(error));
      }
    },
    [conversationId, conversations, reloadMessages],
  );

  /** Stores active time so a resumed session continues the count. */
  const saveActiveTime = useCallback(
    async (activeSeconds: number) => {
      // Re-read: the session may have been ended meanwhile (end() stores the final time).
      const current = await repos.conversations.get(conversationId).catch(() => null);
      if (current?.status !== 'active') return;
      await repos.conversations.update(conversationId, { durationSec: Math.round(activeSeconds) }).catch(() => undefined);
    },
    [conversationId, repos],
  );

  const end = useCallback(
    async (activeSeconds: number): Promise<boolean> => {
      try {
        await conversations.end(conversationId, { activeSeconds });
        notifyDataChanged();
        return true;
      } catch (error) {
        setActionError(errorMessage(error));
        return false;
      }
    },
    [conversationId, conversations, notifyDataChanged],
  );

  return {
    state,
    messages,
    reloadMessages,
    busy,
    actionError,
    dismissError: () => setActionError(null),
    reload: () => {
      setState({ status: 'loading' });
      fetchChat().then(apply, () => undefined);
    },
    send,
    retry,
    cancel,
    setComment,
    saveActiveTime,
    end,
  };
}
