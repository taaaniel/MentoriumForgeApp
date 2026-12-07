import type { Repositories } from '../repositories';
import type { Id, MemoryItem, MemoryKind, MemoryScope, MemoryStatus } from '../types';
import { clamp, DomainError, normalizeText } from './common';

/**
 * Memory application service. Rules:
 * - user actions (add/edit/delete/pin/lock/approve/reject) always apply;
 * - AI actions (`recordAiMistakeOccurrence`, proposals) never modify locked items;
 * - repeated mistakes are merged: an equal (normalised) active mistake gets
 *   `occurrences + 1` instead of a duplicate entry.
 */

export interface MemoryFilter {
  readonly scope?: MemoryScope;
  readonly agentId?: Id | null;
  readonly kinds?: readonly MemoryKind[];
  readonly statuses?: readonly MemoryStatus[];
  readonly pinnedOnly?: boolean;
  /** Case/diacritics-insensitive substring search. */
  readonly search?: string;
}

export interface NewMemoryInput {
  readonly scope: MemoryScope;
  readonly agentId?: Id | null;
  readonly conversationId?: Id | null;
  readonly kind: MemoryKind;
  readonly content: string;
  readonly importance?: number;
  readonly pinned?: boolean;
  readonly locked?: boolean;
}

export interface MemoryEdit {
  readonly content?: string;
  readonly kind?: MemoryKind;
  readonly scope?: MemoryScope;
  readonly agentId?: Id | null;
  readonly importance?: number;
}

export interface MemoryService {
  list(filter?: MemoryFilter): Promise<MemoryItem[]>;
  /** User-created item (status 'active'). Mistakes merge into an existing equal mistake. */
  add(input: NewMemoryInput): Promise<MemoryItem>;
  edit(id: Id, patch: MemoryEdit): Promise<MemoryItem>;
  remove(id: Id): Promise<void>;
  setPinned(id: Id, pinned: boolean): Promise<MemoryItem>;
  setLocked(id: Id, locked: boolean): Promise<MemoryItem>;
  /**
   * Approves a proposal (optionally with user edits). A mistake equal to an
   * existing active one is merged (occurrences + 1) and the proposal archived;
   * the returned item is the one that is active afterwards.
   */
  approve(id: Id, edits?: MemoryEdit): Promise<MemoryItem>;
  reject(id: Id): Promise<MemoryItem>;
  /** Active mistake equal (normalised) to `content` in the same scope/agent, if any. */
  findEqualActiveMistake(content: string, scope: MemoryScope, agentId: Id | null): Promise<MemoryItem | null>;
  /** AI saw a known mistake again: occurrences + 1 unless locked. Returns whether it changed. */
  recordAiMistakeOccurrence(id: Id): Promise<boolean>;
}

function normalizeImportance(value: number | undefined): number {
  return Math.round(clamp(value ?? 3, 1, 5));
}

export function createMemoryService(repos: Repositories): MemoryService {
  async function requireItem(id: Id): Promise<MemoryItem> {
    const item = await repos.memory.get(id);
    if (!item) throw new DomainError('not_found', `Element pamięci ${id} nie istnieje.`);
    return item;
  }

  function requireContent(content: string): string {
    const value = content.trim();
    if (!value) throw new DomainError('validation', 'Treść pamięci nie może być pusta.');
    return value;
  }

  async function findEqualActiveMistake(content: string, scope: MemoryScope, agentId: Id | null): Promise<MemoryItem | null> {
    const key = normalizeText(content);
    if (!key) return null;
    const candidates = await repos.memory.list({ kinds: ['mistake'], statuses: ['active'] });
    return (
      candidates.find(
        (m) =>
          normalizeText(m.content) === key &&
          (m.scope === 'global' || scope === 'global' || m.agentId === agentId),
      ) ?? null
    );
  }

  async function bump(item: MemoryItem): Promise<MemoryItem> {
    return repos.memory.update(item.id, { occurrences: item.occurrences + 1 });
  }

  return {
    async list(filter = {}) {
      const items = await repos.memory.list({
        scope: filter.scope,
        agentId: filter.agentId,
        kinds: filter.kinds,
        statuses: filter.statuses,
      });
      const needle = filter.search ? normalizeText(filter.search) : '';
      return items
        .filter((m) => (!filter.pinnedOnly || m.pinned) && (!needle || normalizeText(m.content).includes(needle)))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.importance - a.importance || b.updatedAt.localeCompare(a.updatedAt));
    },

    async add(input) {
      const content = requireContent(input.content);
      const agentId = input.scope === 'global' ? null : (input.agentId ?? null);
      if (input.scope === 'agent' && !agentId) throw new DomainError('validation', 'Pamięć agenta wymaga agentId.');
      if (input.kind === 'mistake') {
        const existing = await findEqualActiveMistake(content, input.scope, agentId);
        if (existing) return bump(existing);
      }
      return repos.memory.create({
        scope: input.scope,
        agentId,
        conversationId: input.conversationId ?? null,
        kind: input.kind,
        content,
        importance: normalizeImportance(input.importance),
        pinned: input.pinned ?? false,
        locked: input.locked ?? false,
        status: 'active',
        source: 'user',
        occurrences: 1,
      });
    },

    async edit(id, patch) {
      await requireItem(id);
      return repos.memory.update(id, {
        ...(patch.content !== undefined ? { content: requireContent(patch.content) } : {}),
        ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
        ...(patch.scope !== undefined ? { scope: patch.scope } : {}),
        ...(patch.agentId !== undefined ? { agentId: patch.agentId } : {}),
        ...(patch.importance !== undefined ? { importance: normalizeImportance(patch.importance) } : {}),
      });
    },

    async remove(id) {
      await repos.memory.delete(id);
    },

    async setPinned(id, pinned) {
      await requireItem(id);
      return repos.memory.update(id, { pinned });
    },

    async setLocked(id, locked) {
      await requireItem(id);
      return repos.memory.update(id, { locked });
    },

    async approve(id, edits = {}) {
      const item = await requireItem(id);
      if (item.status === 'active') return item;
      const content = edits.content !== undefined ? requireContent(edits.content) : item.content;
      const kind = edits.kind ?? item.kind;
      const scope = edits.scope ?? item.scope;
      const agentId = scope === 'global' ? null : (edits.agentId ?? item.agentId);
      if (kind === 'mistake') {
        const existing = await findEqualActiveMistake(content, scope, agentId);
        if (existing && existing.id !== item.id) {
          await repos.memory.update(item.id, { status: 'archived' });
          return bump(existing);
        }
      }
      return repos.memory.update(id, {
        content,
        kind,
        scope,
        agentId,
        importance: normalizeImportance(edits.importance ?? item.importance),
        status: 'active',
      });
    },

    async reject(id) {
      const item = await requireItem(id);
      return repos.memory.update(item.id, { status: 'rejected' });
    },

    findEqualActiveMistake,

    async recordAiMistakeOccurrence(id) {
      const item = await requireItem(id);
      if (item.locked || item.status !== 'active') return false;
      await bump(item);
      return true;
    },
  };
}
