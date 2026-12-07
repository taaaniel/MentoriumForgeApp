/** @jest-environment node */
import { createFlashcardService } from '@/domain/services/flashcardService';

import { createTestRepositories } from '../testing/testDb';

const NOW = new Date(2026, 0, 5, 9, 0);

async function setup() {
  const { db, repos } = createTestRepositories();
  const service = createFlashcardService(repos, { clock: () => NOW });
  const deck = await service.createDeck('Root');
  return { db, repos, service, deck };
}

describe('SQLite flashcards + FSRS persistence', () => {
  it('persists cards (with codeLanguage), review items, logs, undo and settings', async () => {
    const { repos, service, deck } = await setup();
    const code = await service.create({ deckId: deck.id, type: 'code', front: 'Q', back: 'x()', codeLanguage: 'csharp' });
    expect(await repos.flashcards.get(code.id)).toMatchObject({ codeLanguage: 'csharp' });
    const cloze = await service.create({ deckId: deck.id, type: 'cloze', front: '{{c1::a}} {{c2::b}}', back: '' });
    expect(await repos.reviews.listItems({ flashcardIds: [cloze.id] })).toHaveLength(2);

    const [item] = await repos.reviews.listItems({ flashcardIds: [code.id] });
    const { item: reviewed, log } = await service.review(item!.id, 'good', { now: NOW, durationMs: 1500.4 });
    expect(await repos.reviews.getItem(item!.id)).toEqual(reviewed);
    expect(await repos.reviews.listLogs({ flashcardId: code.id })).toEqual([log]);
    expect(log).toMatchObject({ durationMs: 1500, prior: { state: 'new', reps: 0 } });
    expect(await repos.reviews.lastLog()).toEqual(log);

    const restored = await service.undoLastReview();
    expect(restored).toMatchObject({ state: 'new', reps: 0, dueAt: item!.dueAt });
    expect(await repos.reviews.listLogs()).toHaveLength(0);

    expect(await repos.reviews.getSettings()).toMatchObject({ desiredRetention: 0.9, updatedAt: null });
    await service.updateSettings({ desiredRetention: 0.85 });
    const saved = await service.updateSettings({ dailyReviewLimit: 50 });
    expect(saved).toMatchObject({ desiredRetention: 0.85, dailyReviewLimit: 50, dailyNewLimit: 20 });
    expect(await repos.reviews.getSettings()).toEqual(saved);
  });

  it('queues with daily limits over SQLite and filters logs by time range', async () => {
    const { repos, service, deck } = await setup();
    await service.updateSettings({ dailyNewLimit: 1 });
    await service.create({ deckId: deck.id, type: 'basic', front: 'a', back: '1' });
    await service.create({ deckId: deck.id, type: 'basic', front: 'b', back: '2' });
    const queue = await service.getDueQueue({ now: NOW });
    expect(queue.counts.new).toBe(1);
    await service.review(queue.entries[0]!.item.id, 'easy', { now: NOW });
    expect((await service.getDueQueue({ now: NOW })).counts.new).toBe(0);
    expect(await repos.reviews.listLogs({ since: new Date(2026, 0, 6).toISOString() })).toHaveLength(0);
  });

  it('cascades items and logs when a card or deck is deleted', async () => {
    const { repos, service, deck } = await setup();
    const sub = await service.createDeck('Sub', deck.id);
    const card = await service.create({ deckId: sub.id, type: 'reversed', front: 'p', back: 'q' });
    const [item] = await repos.reviews.listItems({ flashcardIds: [card.id] });
    await service.review(item!.id, 'good', { now: NOW });
    await service.deleteDeck(deck.id);
    expect(await repos.flashcards.listDecks()).toHaveLength(0);
    expect(await repos.flashcards.get(card.id)).toBeNull();
    expect(await repos.reviews.listItems()).toHaveLength(0);
    expect(await repos.reviews.listLogs()).toHaveLength(0);
  });
});
