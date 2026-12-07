import { useCallback, useRef, useState } from 'react';

import { useAppServices, useServiceQuery } from '@/app-services';
import {
  createFlashcardService,
  deckPath,
  errorMessage,
  exportFlashcards,
  SRS_SETTINGS_BOUNDS,
  type Deck,
  type DueQueue,
  type Flashcard,
  type FlashcardExportFormat,
  type FlashcardStats,
  type Id,
  type SrsSettings,
  type SrsSettingsPatch,
} from '@/domain';

import { parseIntegerInput, parseRetentionPercent } from './helpers';
import { flashcardStrings as t } from './strings';
import { shareExportFile } from './shareExport';

export interface DeckOverview {
  readonly deck: Deck;
  readonly path: string;
  readonly cards: readonly Flashcard[];
  readonly counts: DueQueue['counts'];
}

export interface FlashcardsOverview {
  readonly decks: readonly DeckOverview[];
  readonly allDecks: readonly Deck[];
  readonly stats: FlashcardStats;
  readonly proposals: readonly Flashcard[];
  readonly settings: SrsSettings;
  readonly activeCards: number;
}

/** Parses the numeric settings form; returns patch or a Polish error message. */
export function buildSettingsPatch(input: { retentionPercent: string; newLimit: string; reviewLimit: string }): SrsSettingsPatch | string {
  const retention = parseRetentionPercent(input.retentionPercent);
  const newLimit = parseIntegerInput(input.newLimit);
  const reviewLimit = parseIntegerInput(input.reviewLimit);
  const b = SRS_SETTINGS_BOUNDS;
  if (retention === null || retention < b.desiredRetention.min || retention > b.desiredRetention.max) {
    return `Retencja musi być w zakresie ${b.desiredRetention.min * 100}–${b.desiredRetention.max * 100}%.`;
  }
  if (newLimit === null || newLimit < b.dailyNewLimit.min || newLimit > b.dailyNewLimit.max) {
    return `Limit nowych fiszek: liczba całkowita ${b.dailyNewLimit.min}–${b.dailyNewLimit.max}.`;
  }
  if (reviewLimit === null || reviewLimit < b.dailyReviewLimit.min || reviewLimit > b.dailyReviewLimit.max) {
    return `Limit powtórek: liczba całkowita ${b.dailyReviewLimit.min}–${b.dailyReviewLimit.max}.`;
  }
  return { desiredRetention: retention, dailyNewLimit: newLimit, dailyReviewLimit: reviewLimit };
}

/** View-model of `/flashcards`: decks with counts, stats, proposals, settings + actions. */
export function useFlashcards() {
  const { repos, notifyDataChanged } = useAppServices();
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const running = useRef(false);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useServiceQuery<FlashcardsOverview>(async (s) => {
    const svc = createFlashcardService(s.repos);
    const [allDecks, stats, proposals, settings, active] = await Promise.all([
      svc.listDecks(),
      svc.getStats(),
      svc.list({ statuses: ['proposed'] }),
      svc.getSettings(),
      svc.list({ statuses: ['active', 'suspended'] }),
    ]);
    const cardsByDeck = new Map<Id, Flashcard[]>();
    for (const card of active) {
      const cards = cardsByDeck.get(card.deckId);
      if (cards) cards.push(card);
      else cardsByDeck.set(card.deckId, [card]);
    }
    const decks = await Promise.all(
      allDecks.map(async (deck) => ({ deck, path: deckPath(deck.id, allDecks), counts: (await svc.getDueQueue({ deckId: deck.id })).counts, cards: cardsByDeck.get(deck.id) ?? [] })),
    );
    decks.sort((a, b) => a.path.localeCompare(b.path, 'pl'));
    return { decks, allDecks, stats, proposals, settings, activeCards: active.length };
  });

  const run = useCallback(
    async (label: string, action: () => Promise<unknown>): Promise<boolean> => {
      if (running.current) return false;
      running.current = true;
      setBusy(label);
      setActionError(null);
      setNotice(null);
      try {
        await action();
        notifyDataChanged();
        return true;
      } catch (e) {
        setActionError(errorMessage(e));
        return false;
      } finally {
        running.current = false;
        setBusy(null);
      }
    },
    [notifyDataChanged],
  );

  const svc = useCallback(() => createFlashcardService(repos), [repos]);

  const decide = useCallback((id: Id, accepted: boolean) => run(`proposal-${id}`, () => (accepted ? svc().accept(id) : svc().reject(id))), [run, svc]);
  const createDeck = useCallback((name: string, parentId: Id | null) => run('deck', () => svc().createDeck(name.trim(), parentId)), [run, svc]);

  const saveSettings = useCallback(
    async (input: { retentionPercent: string; newLimit: string; reviewLimit: string }) => {
      const patch = buildSettingsPatch(input);
      if (typeof patch === 'string') {
        setActionError(patch);
        return false;
      }
      const ok = await run('settings', () => svc().updateSettings(patch));
      if (ok) setNotice(t.settingsSaved);
      return ok;
    },
    [run, svc],
  );

  const exportAs = useCallback(
    (format: FlashcardExportFormat) =>
      run('export', async () => {
        const service = svc();
        const [decks, cards] = await Promise.all([service.listDecks(), service.list({ statuses: ['active', 'suspended'] })]);
        if (cards.length === 0) throw new Error(t.exportEmpty);
        const file = exportFlashcards({ cards, decks, exportedAt: new Date().toISOString(), title: 'Fiszki' }, format);
        await shareExportFile(file, t.exportShareTitle);
      }),
    [run, svc],
  );

  return {
    overview: query.data ?? null,
    loading: query.loading && !query.data,
    error: query.error,
    reload: query.reload,
    busy,
    actionError,
    notice,
    dismissError: () => setActionError(null),
    decide,
    createDeck,
    saveSettings,
    exportAs,
  };
}
