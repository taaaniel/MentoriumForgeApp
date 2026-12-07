import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppServices } from '@/app-services';
import {
  conversationToMarkdown,
  createCardsFromMistakes,
  errorMessage,
  safeNoteFileName,
  type Agent,
  type AnalysisFailure,
  type Conversation,
  type FeedbackView,
  type NextLessonEdit,
  type SessionAnalysis,
  type SuggestionKey,
} from '@/domain';

import { shareMarkdownFile } from './shareMarkdown';
import { feedbackStrings as t } from './strings';

export type FeedbackPhase =
  | { readonly kind: 'loading' }
  | { readonly kind: 'analyzing' }
  | { readonly kind: 'failed'; readonly failure: Pick<AnalysisFailure, 'code' | 'message' | 'problems'> }
  | { readonly kind: 'not_ended' }
  | { readonly kind: 'error'; readonly message: string }
  | { readonly kind: 'ready'; readonly view: FeedbackView };

interface Loaded {
  readonly next: FeedbackPhase | 'analyze';
  readonly conversation: Conversation | null;
  readonly agent: Agent | null;
}

/**
 * Feedback view-model. Opening the screen for an ended conversation without
 * feedback runs the analysis (cancellable). Failures never lose data: the
 * conversation stays 'ended' and analysis can be retried.
 */
export function useFeedback(conversationId: string) {
  const services = useAppServices();
  const { repos, feedback, notifyDataChanged } = services;
  const [phase, setPhase] = useState<FeedbackPhase>({ kind: 'loading' });
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const autoAnalyzed = useRef(false);

  const analyze = useCallback(async () => {
    const abort = new AbortController();
    controller.current = abort;
    setPhase({ kind: 'analyzing' });
    try {
      const result = await services.analyze(conversationId, { signal: abort.signal });
      if (!result.ok) {
        setPhase({ kind: 'failed', failure: { code: result.code, message: result.message, problems: result.problems } });
        return;
      }
      notifyDataChanged();
      const view = await feedback.get(conversationId);
      setConversation(await repos.conversations.get(conversationId));
      setPhase(view ? { kind: 'ready', view } : { kind: 'error', message: t.loadErrorTitle });
    } catch (error) {
      setPhase({ kind: 'failed', failure: { code: 'llm_error', message: errorMessage(error), problems: [] } });
    } finally {
      controller.current = null;
    }
  }, [conversationId, feedback, notifyDataChanged, repos, services]);

  /** Loads conversation + feedback; 'analyze' means feedback is missing for an ended conversation. */
  const fetchFeedback = useCallback(async (): Promise<Loaded> => {
    try {
      const conv = await repos.conversations.get(conversationId);
      if (!conv) throw new Error('Rozmowa nie istnieje.');
      const ag = await repos.agents.get(conv.agentId);
      const view = await feedback.get(conversationId);
      const next: FeedbackPhase | 'analyze' = view
        ? { kind: 'ready', view }
        : conv.status === 'active'
          ? { kind: 'not_ended' }
          : conv.status === 'ended'
            ? 'analyze'
            : { kind: 'error', message: t.loadErrorTitle };
      return { next, conversation: conv, agent: ag };
    } catch (error) {
      return { next: { kind: 'error', message: errorMessage(error) }, conversation: null, agent: null };
    }
  }, [conversationId, feedback, repos]);

  const applyLoaded = useCallback(
    ({ next: result, conversation: conv, agent: ag }: Loaded) => {
      if (conv) setConversation(conv);
      if (ag) setAgent(ag);
      if (result !== 'analyze') {
        setPhase(result);
      } else if (!autoAnalyzed.current) {
        autoAnalyzed.current = true;
        void analyze();
      } else {
        setPhase({ kind: 'failed', failure: { code: 'llm_error', message: t.failedHint, problems: [] } });
      }
    },
    [analyze],
  );

  useEffect(() => {
    fetchFeedback().then(applyLoaded, () => undefined);
  }, [applyLoaded, fetchFeedback]);

  useEffect(() => () => controller.current?.abort(), []);

  const cancelAnalysis = useCallback(() => controller.current?.abort(), []);

  const mutate = useCallback(
    async (label: string, run: () => Promise<FeedbackView | void>) => {
      setBusy(label);
      setActionError(null);
      try {
        const view = await run();
        const next = view ?? (await feedback.get(conversationId));
        if (next) setPhase({ kind: 'ready', view: next });
        notifyDataChanged();
        return true;
      } catch (error) {
        setActionError(errorMessage(error));
        return false;
      } finally {
        setBusy(null);
      }
    },
    [conversationId, feedback, notifyDataChanged],
  );

  const decide = (key: SuggestionKey, decision: 'accepted' | 'rejected') =>
    mutate(key, () => feedback.decide(conversationId, key, decision));
  const decideAll = (decision: 'accepted' | 'rejected') => mutate('all', () => feedback.decideAll(conversationId, decision));
  const saveEdits = (edited: SessionAnalysis) => mutate('edit', () => feedback.editAnalysis(conversationId, edited));
  const revertEdits = () => mutate('revert', () => feedback.revertEdits(conversationId));
  const setComment = (comment: string | null) => mutate('comment', () => feedback.setComment(conversationId, comment));
  const editNextLesson = (edit: NextLessonEdit) => mutate('plan', () => feedback.editNextLesson(conversationId, edit));
  const forceTopics = (topics: readonly string[]) =>
    mutate('force', async () => {
      if (!conversation) return;
      await feedback.forceTopics(conversation.agentId, topics);
    });

  /** Proposes flashcards from the analysis mistakes (proposed, never auto-activated); returns the created count or null on error. */
  const createMistakeCards = useCallback(async (): Promise<{ created: number; skipped: number } | null> => {
    setBusy('cards');
    setActionError(null);
    try {
      const result = await createCardsFromMistakes(repos, conversationId);
      notifyDataChanged();
      return { created: result.created.length, skipped: result.skipped.length };
    } catch (error) {
      setActionError(`${t.mistakeCardsError}: ${errorMessage(error)}`);
      return null;
    } finally {
      setBusy(null);
    }
  }, [repos, conversationId, notifyDataChanged]);

  const exportMarkdown = useCallback(async () => {
    if (!conversation) return false;
    setBusy('export');
    setActionError(null);
    try {
      const [messages, view, cards, ag] = await Promise.all([
        repos.messages.listByConversation(conversationId),
        feedback.get(conversationId),
        repos.flashcards.list(),
        repos.agents.get(conversation.agentId),
      ]);
      const markdown = conversationToMarkdown({
        conversation,
        agent: ag ?? { name: agent?.name ?? '—', templateId: 'custom' },
        messages,
        feedback: view?.feedback ?? null,
        lessonPlan: view?.lessonPlan ?? null,
        flashcards: cards.filter((c) => c.sourceConversationId === conversationId && c.status !== 'rejected'),
      });
      await shareMarkdownFile(safeNoteFileName(conversation), markdown, t.exportShareTitle);
      return true;
    } catch (error) {
      setActionError(`${t.exportErrorTitle}: ${errorMessage(error)}`);
      return false;
    } finally {
      setBusy(null);
    }
  }, [agent, conversation, conversationId, feedback, repos]);

  return {
    phase,
    conversation,
    agent,
    busy,
    actionError,
    dismissError: () => setActionError(null),
    reload: () => {
      setPhase({ kind: 'loading' });
      fetchFeedback().then(applyLoaded, () => undefined);
    },
    analyze,
    cancelAnalysis,
    decide,
    decideAll,
    saveEdits,
    revertEdits,
    setComment,
    editNextLesson,
    forceTopics,
    exportMarkdown,
    createMistakeCards,
  };
}
