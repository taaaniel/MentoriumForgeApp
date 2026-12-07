import type { Repositories } from '../repositories';
import type {
  AnalysisMistake,
  Conversation,
  Flashcard,
  Id,
  IsoDateTime,
  KnowledgeRating,
  KnowledgeTopic,
  MemoryItem,
} from '../types';
import { type Clock, clamp, normalizeText, systemClock } from './common';

/* ───────────────────────────── Pure helpers ───────────────────────────── */

export const MAX_TOPIC_DEPTH = 5;
const MAX_NAME_LENGTH = 60;
/** Score assigned to a topic where the analysis found a mistake / a gap. */
export const MISTAKE_RATING = 30;
export const GAP_RATING = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Parses 'Frontend > React > Rendering' (also '/', '›', '→') into clean path segments. */
export function parseTopicPath(raw: string): string[] {
  return raw
    .split(/\s*(?:>|›|→|\/)\s*/)
    .map((part) => part.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LENGTH).trim())
    .filter((part) => part !== '')
    .slice(0, MAX_TOPIC_DEPTH);
}

/**
 * Mastery = weighted average of ratings where the newest has weight 1 and each
 * older one 0.7× the previous (recent results matter most). Empty → 0.
 */
export function computeMastery(ratings: readonly Pick<KnowledgeRating, 'score' | 'createdAt'>[]): number {
  if (ratings.length === 0) return 0;
  const newestFirst = [...ratings].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).reverse();
  let weight = 1;
  let sum = 0;
  let total = 0;
  for (const rating of newestFirst) {
    sum += rating.score * weight;
    total += weight;
    weight *= 0.7;
  }
  return Math.round(clamp(sum / total, 0, 100));
}

/** Days until the next verification: the lower the mastery, the sooner. */
export function reviewIntervalDays(mastery: number): number {
  if (mastery < 25) return 1;
  if (mastery < 50) return 3;
  if (mastery < 75) return 7;
  if (mastery < 90) return 14;
  return 30;
}

export function computeNextReviewAt(mastery: number, from: Date): IsoDateTime {
  return new Date(from.getTime() + reviewIntervalDays(mastery) * DAY_MS).toISOString();
}

export function isTopicDue(topic: Pick<KnowledgeTopic, 'nextReviewAt'>, now: Date): boolean {
  return topic.nextReviewAt !== null && topic.nextReviewAt <= now.toISOString();
}

/** Deterministic: due topics first, then lowest mastery, then earliest review date. */
export function pickNextTopics(
  topics: readonly KnowledgeTopic[],
  now: Date,
  options: { limit?: number; dueOnly?: boolean } = {},
): KnowledgeTopic[] {
  const limit = options.limit ?? 5;
  return topics
    .filter((t) => t.nextReviewAt !== null && (!options.dueOnly || isTopicDue(t, now)))
    .sort((a, b) => {
      const due = Number(isTopicDue(b, now)) - Number(isTopicDue(a, now));
      return due || a.mastery - b.mastery || (a.nextReviewAt ?? '').localeCompare(b.nextReviewAt ?? '') || a.id.localeCompare(b.id);
    })
    .slice(0, limit);
}

/* ───────────────────────────── Service ───────────────────────────── */

export interface RelatedMistake {
  readonly key: string;
  readonly text: string;
  readonly correction: string | null;
  readonly conversationId: Id | null;
}

export interface TopicDetails {
  readonly topic: KnowledgeTopic;
  /** Oldest first. */
  readonly ratings: readonly KnowledgeRating[];
  readonly mistakes: readonly RelatedMistake[];
  readonly conversations: readonly Conversation[];
  readonly flashcards: readonly Flashcard[];
}

export interface KnowledgeService {
  /** Updates the map from the stored feedback of an analysed conversation. */
  applyAnalysis(conversationId: Id): Promise<readonly Id[]>;
  /** Adds a manual (user) rating and recalculates mastery + next review. */
  rateTopic(topicId: Id, score: number, note?: string): Promise<KnowledgeTopic>;
  getTopicDetails(topicId: Id): Promise<TopicDetails | null>;
  suggestNextTopics(options?: { limit?: number; dueOnly?: boolean }): Promise<KnowledgeTopic[]>;
}

export function createKnowledgeService(repos: Repositories, clock: Clock = systemClock): KnowledgeService {
  const repo = repos.knowledge;

  /** Parents without own ratings show the average of their children. */
  async function refreshAncestors(topicId: Id): Promise<void> {
    const all = await repo.listTopics();
    const byId = new Map(all.map((t) => [t.id, t]));
    let parentId = byId.get(topicId)?.parentId ?? null;
    while (parentId) {
      const parent = byId.get(parentId);
      if (!parent) break;
      if ((await repo.listRatings(parent.id)).length === 0) {
        const children = all.filter((t) => t.parentId === parent.id).map((t) => byId.get(t.id)!);
        const mastery = Math.round(children.reduce((s, c) => s + c.mastery, 0) / Math.max(children.length, 1));
        const updated = await repo.updateTopic(parent.id, { mastery });
        byId.set(parent.id, updated);
      }
      parentId = parent.parentId;
    }
  }

  async function recompute(topicId: Id): Promise<KnowledgeTopic> {
    const mastery = computeMastery(await repo.listRatings(topicId));
    const updated = await repo.updateTopic(topicId, { mastery, nextReviewAt: computeNextReviewAt(mastery, clock()) });
    await refreshAncestors(topicId);
    return updated;
  }

  return {
    async applyAnalysis(conversationId) {
      const feedback = await repos.feedback.getByConversation(conversationId);
      if (!feedback) return [];
      const analysis = feedback.edited ?? feedback.original;
      const entries: { path: string[]; score: number; note: string }[] = [];
      for (const mistake of analysis.mistakes) {
        const path = mistake.topic ? parseTopicPath(mistake.topic) : [];
        if (path.length > 0) entries.push({ path, score: MISTAKE_RATING, note: mistake.explanation || mistake.correction });
      }
      for (const gap of analysis.knowledgeGaps) {
        const path = parseTopicPath(gap);
        if (path.length > 0) entries.push({ path, score: GAP_RATING, note: gap });
      }
      const touched: Id[] = [];
      for (const entry of entries) {
        const topic = await repo.upsertPath(entry.path);
        const existing = await repo.listRatings(topic.id);
        const note = entry.note.slice(0, 300);
        // Idempotent: re-applying an edited analysis must not duplicate ratings.
        if (existing.some((r) => r.conversationId === conversationId && r.source === 'ai' && r.note === note)) continue;
        await repo.addRating({ topicId: topic.id, conversationId, score: entry.score, source: 'ai', note });
        await recompute(topic.id);
        if (!touched.includes(topic.id)) touched.push(topic.id);
      }
      return touched;
    },

    async rateTopic(topicId, score, note = '') {
      await repo.addRating({ topicId, conversationId: null, score: Math.round(clamp(score, 0, 100)), source: 'user', note });
      return recompute(topicId);
    },

    async getTopicDetails(topicId) {
      const topic = await repo.getTopic(topicId);
      if (!topic) return null;
      const ratings = await repo.listRatings(topicId);
      const name = normalizeText(topic.name);
      const pathKey = normalizeText(topic.path.join(' '));
      const mentions = (text: string): boolean => name.length >= 3 && normalizeText(text).includes(name);

      const conversationIds = [...new Set(ratings.map((r) => r.conversationId).filter((id): id is Id => id !== null))];
      const conversations: Conversation[] = [];
      const mistakes: RelatedMistake[] = [];
      for (const id of conversationIds) {
        const conversation = await repos.conversations.get(id);
        if (conversation) conversations.push(conversation);
        const feedback = await repos.feedback.getByConversation(id);
        const analysis = feedback ? (feedback.edited ?? feedback.original) : null;
        analysis?.mistakes.forEach((m: AnalysisMistake, i) => {
          if (m.topic && normalizeText(parseTopicPath(m.topic).join(' ')) === pathKey) {
            mistakes.push({ key: `analysis:${id}:${i}`, text: m.original, correction: m.correction, conversationId: id });
          }
        });
      }
      const memoryMistakes: MemoryItem[] = (await repos.memory.list({ statuses: ['active'] })).filter(
        (m) => m.kind === 'mistake' && mentions(m.content),
      );
      for (const m of memoryMistakes) {
        mistakes.push({ key: `memory:${m.id}`, text: m.content, correction: null, conversationId: m.conversationId });
      }

      const flashcards = (await repos.flashcards.list()).filter(
        (c) => c.tags.some((tag) => normalizeText(tag) === name) || mentions(c.front),
      );
      return { topic, ratings, mistakes, conversations, flashcards };
    },

    async suggestNextTopics(options = {}) {
      return pickNextTopics(await repo.listTopics(), clock(), options);
    },
  };
}
