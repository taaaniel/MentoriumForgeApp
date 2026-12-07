import { createInMemoryRepositories } from '../testing';
import { DomainError } from './common';
import { clozeOrdinals, expectedItemKeys, renderClozePrompt, renderReviewItem } from './flashcardContent';
import { createFlashcardService, DuplicateFlashcardError, type FlashcardService } from './flashcardService';
import { formatInterval } from './fsrs';

/** Local-time dates so "today" does not depend on the machine's timezone. */
const at = (day: number, hour = 9, minute = 0) => new Date(2026, 0, day, hour, minute);
const NOW = at(5);

async function setup() {
  const repos = createInMemoryRepositories();
  const service = createFlashcardService(repos, { clock: () => NOW });
  const deck = await service.createDeck('Angielski');
  return { repos, service, deck };
}

async function addBasic(service: FlashcardService, deckId: string, front: string) {
  return service.create({ deckId, type: 'basic', front, back: `${front} (odp.)` });
}

describe('flashcard content', () => {
  it('parses cloze deletions and renders prompts', () => {
    const text = 'The {{c1::capital}} of {{c2::France::country}} is {{c1::Paris}}.';
    expect(clozeOrdinals(text)).toEqual([1, 2]);
    expect(renderClozePrompt(text, 1)).toBe('The [...] of France is [...].');
    expect(renderClozePrompt(text, 2)).toBe('The capital of [country] is Paris.');
    expect(expectedItemKeys({ type: 'reversed', front: 'x' })).toEqual([
      { kind: 'forward', ordinal: 0 },
      { kind: 'reverse', ordinal: 0 },
    ]);
    expect(expectedItemKeys({ type: 'cloze', front: 'no deletions' })).toEqual([{ kind: 'forward', ordinal: 0 }]);
  });

  it('formats intervals compactly', () => {
    const from = at(5);
    expect(formatInterval(from, new Date(from.getTime() + 60_000))).toBe('1 min');
    expect(formatInterval(from, new Date(from.getTime() + 4 * 86_400_000))).toBe('4 d');
    expect(formatInterval(from, new Date(from.getTime() + 90 * 86_400_000))).toBe('3 mies.');
  });
});

describe('FlashcardService — cards and items', () => {
  it('expands items per type: basic/code 1, reversed 2, cloze one per deletion', async () => {
    const { service, deck } = await setup();
    const basic = await addBasic(service, deck.id, 'dog');
    const reversed = await service.create({ deckId: deck.id, type: 'reversed', front: 'kot', back: 'cat' });
    const cloze = await service.create({ deckId: deck.id, type: 'cloze', front: '{{c1::He}} {{c2::goes}} {{c1::home}}', back: 'Present Simple' });
    const code = await service.create({ deckId: deck.id, type: 'code', front: 'Typ zwracany?', back: 'const x = 1;', codeLanguage: ' typescript ' });

    expect(await service.itemsOf(basic.id)).toHaveLength(1);
    expect((await service.itemsOf(reversed.id)).map((i) => i.kind)).toEqual(['forward', 'reverse']);
    expect((await service.itemsOf(cloze.id)).map((i) => [i.kind, i.ordinal])).toEqual([
      ['cloze', 1],
      ['cloze', 2],
    ]);
    expect(code.codeLanguage).toBe('typescript');
    const [codeItem] = await service.itemsOf(code.id);
    expect(renderReviewItem(code, codeItem!).codeLanguage).toBe('typescript');
    const [, reverse] = await service.itemsOf(reversed.id);
    expect(renderReviewItem(reversed, reverse!)).toMatchObject({ prompt: 'cat', answer: 'kot' });
  });

  it('validates content (cloze needs a deletion, basic needs a back)', async () => {
    const { service, deck } = await setup();
    await expect(service.create({ deckId: deck.id, type: 'cloze', front: 'no gaps', back: '' })).rejects.toBeInstanceOf(DomainError);
    await expect(service.create({ deckId: deck.id, type: 'basic', front: 'x', back: '  ' })).rejects.toBeInstanceOf(DomainError);
  });

  it('detects duplicates by normalized front within a deck', async () => {
    const { service, deck } = await setup();
    const other = await service.createDeck('Inna');
    const first = await addBasic(service, deck.id, 'Ja poszedłem!');
    const attempt = service.create({ deckId: deck.id, type: 'basic', front: '  ja  POSZEDLEM ', back: 'b' });
    await expect(attempt).rejects.toBeInstanceOf(DuplicateFlashcardError);
    await expect(attempt).rejects.toMatchObject({ existing: { id: first.id } });
    await expect(addBasic(service, other.id, 'Ja poszedłem!')).resolves.toBeDefined();
    await expect(
      service.create({ deckId: deck.id, type: 'basic', front: 'ja poszedlem', back: 'b', allowDuplicate: true }),
    ).resolves.toBeDefined();
    // Code cards keep operators: these are different.
    await service.create({ deckId: deck.id, type: 'code', front: 'a <= b', back: '1' });
    await expect(service.create({ deckId: deck.id, type: 'code', front: 'a => b', back: '2' })).resolves.toBeDefined();
  });

  it('re-syncs cloze items on edit, keeping the schedule of surviving deletions', async () => {
    const { service, deck } = await setup();
    const card = await service.create({ deckId: deck.id, type: 'cloze', front: '{{c1::a}} {{c2::b}}', back: '' });
    const [c1] = await service.itemsOf(card.id);
    await service.review(c1!.id, 'good', { now: NOW });
    await service.edit(card.id, { front: '{{c1::a}} {{c3::c}}' });
    const items = await service.itemsOf(card.id);
    expect(items.map((i) => i.ordinal)).toEqual([1, 3]);
    expect(items[0]?.reps).toBe(1);
  });

  it('suspends, moves and tags cards', async () => {
    const { service, deck } = await setup();
    const other = await service.createDeck('Sub', deck.id);
    const card = await addBasic(service, deck.id, 'tree');
    await service.suspend(card.id);
    expect((await service.getDueQueue({ now: NOW })).entries).toHaveLength(0);
    await service.unsuspend(card.id);
    await service.moveToDeck([card.id], other.id);
    const tagged = await service.setTags(card.id, ['grammar', ' grammar ', 'Phrasal verbs']);
    expect(tagged.tags).toEqual(['grammar', 'Phrasal-verbs']);
    // Parent deck scope includes subdecks.
    expect((await service.getDueQueue({ deckId: deck.id, now: NOW })).entries).toHaveLength(1);
  });

  it('accepts proposals (creates items) and rejects them; lazily syncs cards activated elsewhere', async () => {
    const { repos, service, deck } = await setup();
    const proposed = await service.create({ deckId: deck.id, type: 'reversed', front: 'p', back: 'q', status: 'proposed' });
    expect(await service.itemsOf(proposed.id)).toHaveLength(0);
    await service.accept(proposed.id, { back: 'q2' });
    expect(await service.itemsOf(proposed.id)).toHaveLength(2);

    const other = await service.create({ deckId: deck.id, type: 'basic', front: 'r', back: 's', status: 'proposed' });
    expect((await service.reject(other.id)).status).toBe('rejected');

    // FeedbackService activates proposals through the repository directly.
    const viaFeedback = await repos.flashcards.create({ deckId: deck.id, type: 'basic', front: 'fb', back: 'x', tags: [], status: 'proposed', sourceConversationId: null });
    await repos.flashcards.update(viaFeedback.id, { status: 'active' });
    const queue = await service.getDueQueue({ now: NOW });
    expect(queue.entries.map((e) => e.card.id)).toContain(viaFeedback.id);
  });
});

describe('FlashcardService — FSRS scheduling', () => {
  it('Good grows the interval; Again sends a review item to relearning', async () => {
    const { service, deck } = await setup();
    const card = await addBasic(service, deck.id, 'house');
    const [item] = await service.itemsOf(card.id);
    let now = NOW;
    let current = (await service.review(item!.id, 'good', { now, durationMs: 3200 })).item;
    // Reach the review state.
    while (current.state !== 'review') {
      now = new Date(current.dueAt);
      current = (await service.review(item!.id, 'good', { now })).item;
    }
    const intervals: number[] = [current.scheduledDays];
    for (let i = 0; i < 3; i += 1) {
      now = new Date(current.dueAt);
      current = (await service.review(item!.id, 'good', { now })).item;
      intervals.push(current.scheduledDays);
    }
    for (let i = 1; i < intervals.length; i += 1) expect(intervals[i]!).toBeGreaterThan(intervals[i - 1]!);

    now = new Date(current.dueAt);
    const { item: lapsed, log } = await service.review(item!.id, 'again', { now });
    expect(lapsed.state).toBe('relearning');
    expect(lapsed.lapses).toBe(1);
    expect(log).toMatchObject({ rating: 'again', stateAfter: 'relearning', prior: { state: 'review' } });
    expect(log.elapsedDays).toBeGreaterThan(0);
  });

  it('previews four ordered intervals and respects desired retention', async () => {
    const { service, deck } = await setup();
    const card = await addBasic(service, deck.id, 'cat');
    const [item] = await service.itemsOf(card.id);
    const preview = await service.previewIntervals(item!.id, { now: NOW });
    expect(preview.map((p) => p.rating)).toEqual(['again', 'hard', 'good', 'easy']);
    const dues = preview.map((p) => new Date(p.dueAt).getTime());
    expect(dues).toEqual([...dues].sort((a, b) => a - b));
    expect(preview[0]?.label).toBe('1 min');

    const lowRetention = (await service.previewIntervals(item!.id, { now: NOW }))[3]!.scheduledDays;
    await service.updateSettings({ desiredRetention: 0.97 });
    const highRetention = (await service.previewIntervals(item!.id, { now: NOW }))[3]!.scheduledDays;
    expect(highRetention).toBeLessThan(lowRetention);
  });

  it('caps intervals at maximumIntervalDays', async () => {
    const { service, deck } = await setup();
    await service.updateSettings({ maximumIntervalDays: 3 });
    const card = await addBasic(service, deck.id, 'sun');
    const [item] = await service.itemsOf(card.id);
    const easy = await service.review(item!.id, 'easy', { now: NOW });
    expect(easy.item.scheduledDays).toBeLessThanOrEqual(3);
  });

  it('undoes the last review', async () => {
    const { repos, service, deck } = await setup();
    const card = await addBasic(service, deck.id, 'moon');
    const [item] = await service.itemsOf(card.id);
    await service.review(item!.id, 'good', { now: NOW });
    const restored = await service.undoLastReview();
    expect(restored).toMatchObject({ id: item!.id, state: 'new', reps: 0, dueAt: item!.dueAt });
    expect(await repos.reviews.listLogs()).toHaveLength(0);
    expect(await service.undoLastReview()).toBeNull();
  });

  it('refuses to review suspended cards', async () => {
    const { service, deck } = await setup();
    const card = await addBasic(service, deck.id, 'star');
    const [item] = await service.itemsOf(card.id);
    await service.suspend(card.id);
    await expect(service.review(item!.id, 'good', { now: NOW })).rejects.toMatchObject({ code: 'invalid_state' });
  });
});

describe('FlashcardService — due queue and limits', () => {
  it('honours the daily new limit, counting today’s reviews from the log', async () => {
    const { service, deck } = await setup();
    await service.updateSettings({ dailyNewLimit: 2 });
    for (const w of ['a1', 'a2', 'a3', 'a4', 'a5']) await addBasic(service, deck.id, w);
    const q1 = await service.getDueQueue({ now: NOW });
    expect(q1.counts).toEqual({ learning: 0, review: 0, new: 2 });
    expect(q1.entries.map((e) => e.card.front)).toEqual(['a1', 'a2']);

    await service.review(q1.entries[0]!.item.id, 'again', { now: NOW });
    const q2 = await service.getDueQueue({ now: new Date(NOW.getTime() + 2 * 60_000) });
    expect(q2.remaining.new).toBe(1);
    expect(q2.counts).toEqual({ learning: 1, review: 0, new: 1 });
    expect(q2.entries[0]?.queue).toBe('learning');

    // Next local day → fresh allowance.
    const tomorrow = await service.getDueQueue({ now: at(6) });
    expect(tomorrow.remaining.new).toBe(2);
  });

  it('honours the daily review limit and orders reviews by due date', async () => {
    const { service, deck } = await setup();
    const cards = [];
    for (const w of ['b1', 'b2', 'b3']) cards.push(await addBasic(service, deck.id, w));
    for (const card of cards) {
      const [item] = await service.itemsOf(card.id);
      let current = (await service.review(item!.id, 'easy', { now: NOW })).item;
      while (current.state !== 'review') current = (await service.review(item!.id, 'easy', { now: new Date(current.dueAt) })).item;
    }
    await service.updateSettings({ dailyReviewLimit: 2, dailyNewLimit: 0 });
    const later = new Date(2026, 5, 1, 9, 0); // well past every first interval
    const queue = await service.getDueQueue({ now: later });
    expect(queue.counts.review).toBe(2);
    expect(queue.entries.every((e) => e.queue === 'review')).toBe(true);

    await service.review(queue.entries[0]!.item.id, 'good', { now: later });
    expect((await service.getDueQueue({ now: later })).counts.review).toBe(1);
  });

  it('shows only one sibling of a reversed card per day', async () => {
    const { service, deck } = await setup();
    await service.create({ deckId: deck.id, type: 'reversed', front: 'pies', back: 'dog' });
    const queue = await service.getDueQueue({ now: NOW });
    expect(queue.entries).toHaveLength(1);
    expect(queue.entries[0]?.item.kind).toBe('forward');
  });

  it('reports stats', async () => {
    const { service, deck } = await setup();
    const a = await addBasic(service, deck.id, 'c1');
    await addBasic(service, deck.id, 'c2');
    await service.create({ deckId: deck.id, type: 'basic', front: 'c3', back: 'x', status: 'proposed' });
    const [item] = await service.itemsOf(a.id);
    await service.review(item!.id, 'good', { now: NOW });
    const stats = await service.getStats({ now: new Date(NOW.getTime() + 60_000) });
    expect(stats.cards).toEqual({ active: 2, proposed: 1, suspended: 0 });
    expect(stats.items.new).toBe(1);
    expect(stats.items.learning + stats.items.review).toBe(1);
    expect(stats.reviewedToday).toBe(1);
    expect(stats.trueRetention30d).toBeNull();
  });

  it('validates settings', async () => {
    const { service } = await setup();
    expect(await service.getSettings()).toMatchObject({ desiredRetention: 0.9, dailyNewLimit: 20, dailyReviewLimit: 200 });
    await expect(service.updateSettings({ desiredRetention: 1.2 })).rejects.toMatchObject({ code: 'validation' });
    await expect(service.updateSettings({ dailyNewLimit: -1 })).rejects.toMatchObject({ code: 'validation' });
    expect(await service.updateSettings({ dailyNewLimit: 5 })).toMatchObject({ dailyNewLimit: 5, desiredRetention: 0.9 });
  });
});
