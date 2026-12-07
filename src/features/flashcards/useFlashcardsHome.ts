import { useCallback, useState } from 'react';

import { useAppServices, useServiceQuery } from '@/app-services';
import {
  errorMessage,
  exportFlashcards,
  type Deck,
  type DueQueue,
  type Flashcard,
  type FlashcardExportFormat,
  type FlashcardStats,
  type SrsSettings,
  type SrsSettingsPatch,
} from '@/domain';

import { orderDecks, type DeckRow } from './helpers';
import { shareExportFile } from './shareFile';
import { flashcardStrings as t } from './strings';
import { useFlashcardService } from './useFlashcardService';

export interface DeckSummary extends DeckRow {
  readonly counts: DueQueue['counts'];
}

export interface FlashcardsHomeData {
  readonly decks: readonly DeckSummary[];
  readonly stats: FlashcardStats;
  readonly settings: SrsSettings;
  readonly proposals: readonly Flashcard[];
}

/** View-model of `/flashcards`: decks with counts, stats, proposals, settings, export. */
export function useFlashcardsHome() {
  const service = useFlashcardService();
  const { notifyDataChanged } = useAppServices();
  const query = useServiceQuery<FlashcardsHomeData>(async () => {
    const [decks, stats, settings, proposals] = await Promise.all([
      service.listDecks(),
      service.getStats(),
      service.getSettings(),
      service.list({ statuses: ['proposed'] }),
    ]);
    const summaries = await Promise.all(
      orderDecks(decks).map(async (row) => ({ ...row, counts: (await service.getDueQueue({ deckId: row.deck.id })).counts })),
    );
    return { decks: summaries, stats, settings, proposals };
  }, [service]);

  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const run = useCallback(
    async <T>(key: string, action: () => Promise<T>): Promise<T | null> => {
      setBusy(key);
      setActionError(null);
      try {
        const result = await action();
        notifyDataChanged();
        return result;
      } catch (error) {
        setActionError(errorMessage(error));
        return null;
      } finally {
        setBusy(null);
      }
    },
    [notifyDataChanged],
  );

  const createDeck = useCallback(
    async (name: string, parentId: string | null): Promise<Deck | null> => run('deck', () => service.createDeck(name, parentId)),
    [run, service],
  );
  const accept = useCallback((id: string) => run(`accept-${id}`, () => service.accept(id)), [run, service]);
  const reject = useCallback((id: string) => run(`reject-${id}`, () => service.reject(id)), [run, service]);

  const saveSettings = useCallback(
    async (patch: SrsSettingsPatch): Promise<boolean> => {
      const saved = await run('settings', () => service.updateSettings(patch));
      setNotice(saved ? t.settingsSaved : null);
      return saved !== null;
    },
    [run, service],
  );

  const exportFile = useCallback(
    async (format: FlashcardExportFormat, deckId: string | null): Promise<boolean> => {
      setNotice(null);
      const file = await run('export', async () => {
        const [decks, cards] = await Promise.all([
          service.listDecks(),
          service.list({ deckId: deckId ?? undefined, includeSubdecks: true, statuses: ['active'] }),
        ]);
        if (cards.length === 0) throw new Error(t.exportEmpty);
        const title = deckId ? (decks.find((d) => d.id === deckId)?.name ?? 'fiszki') : 'fiszki';
        const exported = exportFlashcards({ cards, decks, exportedAt: new Date().toISOString(), title }, format);
        await shareExportFile(exported, t.exportShareTitle);
        return exported;
      });
      if (file) setNotice(t.exportDone(file.fileName));
      return file !== null;
    },
    [run, service],
  );

  const loadDeckCards = useCallback((deckId: string) => service.list({ deckId, statuses: ['active', 'suspended'] }), [service]);

  return {
    data: query.data,
    loadError: query.error,
    loading: query.loading && !query.data,
    reload: query.reload,
    busy,
    actionError,
    notice,
    dismissError: () => setActionError(null),
    createDeck,
    accept,
    reject,
    saveSettings,
    exportFile,
    loadDeckCards,
  };
}
