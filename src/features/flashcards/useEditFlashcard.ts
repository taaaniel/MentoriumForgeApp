import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAppServices } from '@/app-services';
import {
  clozeOrdinals,
  createFlashcardService,
  DuplicateFlashcardError,
  errorMessage,
  getOrCreateDefaultDeck,
  type Deck,
  type Flashcard,
  type FlashcardType,
  type Id,
} from '@/domain';

import { parseTags } from './helpers';

export interface CardForm {
  readonly type: FlashcardType;
  readonly front: string;
  readonly back: string;
  readonly tags: string;
  readonly codeLanguage: string;
  readonly deckId: Id | null;
}

const emptyForm: CardForm = { type: 'basic', front: '', back: '', tags: '', codeLanguage: '', deckId: null };

export function validateCardForm(form: CardForm): string | null {
  if (!form.front.trim()) return form.type === 'cloze' ? 'Wpisz tekst z lukami.' : 'Wpisz przód fiszki.';
  if (form.type === 'cloze' && clozeOrdinals(form.front).length === 0) return 'Tekst musi zawierać lukę, np. {{c1::odpowiedź}}.';
  if (form.type !== 'cloze' && !form.back.trim()) return 'Wpisz tył fiszki.';
  return null;
}

/** Create / edit form logic for one flashcard, with duplicate warning. */
export function useEditFlashcard(cardId: string | undefined, initialDeckId?: string) {
  const { repos, notifyDataChanged } = useAppServices();
  const service = useMemo(() => createFlashcardService(repos), [repos]);
  const [form, setForm] = useState<CardForm>(emptyForm);
  const [decks, setDecks] = useState<readonly Deck[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<Flashcard | null>(null);
  const writing = useRef(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let all = await service.listDecks();
        if (all.length === 0) all = [await getOrCreateDefaultDeck(repos)];
        let next: CardForm = { ...emptyForm, deckId: (initialDeckId && all.some((d) => d.id === initialDeckId) ? initialDeckId : all[0]?.id) ?? null };
        if (cardId) {
          const card = (await service.list()).find((c) => c.id === cardId);
          if (!card) throw new Error('Fiszka nie istnieje.');
          next = { type: card.type, front: card.front, back: card.back, tags: card.tags.join(', '), codeLanguage: card.codeLanguage ?? '', deckId: card.deckId };
        }
        if (!cancelled) {
          setDecks(all);
          setForm(next);
          setLoading(false);
        }
      } catch (e) {
        if (!cancelled) {
          setError(errorMessage(e));
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [service, repos, cardId, initialDeckId]);

  const update = useCallback((patch: Partial<CardForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setDuplicate(null);
    setError(null);
  }, []);

  const save = useCallback(
    async (allowDuplicate = false): Promise<boolean> => {
      if (writing.current) return false;
      const problem = validateCardForm(form);
      if (problem || !form.deckId) {
        setError(problem ?? 'Wybierz talię.');
        return false;
      }
      writing.current = true;
      setSaving(true);
      setError(null);
      try {
        const common = {
          type: form.type,
          front: form.front.trim(),
          back: form.back.trim(),
          tags: parseTags(form.tags),
          codeLanguage: form.type === 'code' ? form.codeLanguage.trim() || null : null,
          deckId: form.deckId,
        };
        if (cardId) {
          const found = allowDuplicate ? null : await service.findDuplicate({ deckId: form.deckId, type: form.type, front: common.front, excludeId: cardId });
          if (found) {
            setDuplicate(found);
            return false;
          }
          await service.edit(cardId, common);
        } else {
          await service.create({ ...common, allowDuplicate });
        }
        notifyDataChanged();
        return true;
      } catch (e) {
        if (e instanceof DuplicateFlashcardError) setDuplicate(e.existing);
        else setError(errorMessage(e));
        return false;
      } finally {
        writing.current = false;
        setSaving(false);
      }
    },
    [form, cardId, service, notifyDataChanged],
  );

  const remove = useCallback(async (): Promise<boolean> => {
    if (!cardId || writing.current) return false;
    writing.current = true;
    setSaving(true);
    try {
      await service.delete(cardId);
      notifyDataChanged();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }, [cardId, service, notifyDataChanged]);

  return { form, update, decks, loading, error, duplicate, saving, save, remove, isEdit: Boolean(cardId) };
}
