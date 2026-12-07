import { createInMemoryRepositories, createScriptedLlmProvider, fixedResolveProvider, SAMPLE_ENGLISH_ANALYSIS } from '../testing';
import { conversationToMarkdown } from '../export/markdown';
import { createConversationService } from './conversationService';
import { createFeedbackService } from './feedbackService';
import { createMemoryService } from './memoryService';
import { ensureDefaults } from './seed';
import { analyzeConversation } from './sessionAnalysis';

/**
 * Full learning loop, pure TS: seed → pick English Coach → converse → end →
 * analyse → edit feedback + decide suggestions → next conversation's context
 * contains the plan, accepted memory, repeated mistake and previous summary.
 */
describe('learning loop (end-to-end)', () => {
  it('carries the previous session into the next conversation context', async () => {
    const repos = createInMemoryRepositories();
    const llm = createScriptedLlmProvider();
    const resolveProvider = fixedResolveProvider(llm);
    const conversations = createConversationService({ repos, resolveProvider });
    const feedbackService = createFeedbackService(repos);

    // 1. seed + pick agent
    const seed = await ensureDefaults(repos);
    const coach = seed.agents.find((a) => a.templateId === 'english-coach');
    if (!coach) throw new Error('English Coach not seeded');

    // 2–4. start + two user turns, every message persisted
    llm.push('Hi! Where did you travel recently?');
    const { conversation, opening } = await conversations.start(coach.id);
    expect(opening.status).toBe('complete');
    expect(conversation.lessonPlanId).toBeNull();

    llm.push('Nice! Błąd: z "last year" używamy Past Simple. ✅ Correct: I went to Paris last year. Powtórz proszę.');
    const turn1 = await conversations.sendUserMessage(conversation.id, 'I have been to Paris last year');
    expect(turn1.assistantMessage.status).toBe('complete');

    llm.push('Great job! What did you like most?');
    await conversations.sendUserMessage(conversation.id, 'I went to Paris last year.');
    await conversations.addComment({ conversationId: conversation.id }, 'Więcej ćwiczeń z czasami proszę');

    const stored = await repos.messages.listByConversation(conversation.id);
    expect(stored.map((m) => `${m.role}:${m.status}`)).toEqual([
      'assistant:complete',
      'user:complete',
      'assistant:complete',
      'user:complete',
      'assistant:complete',
    ]);
    // The first request (opening) had the agent instructions; the turn requests carry history.
    const turnRequest = llm.requests[2];
    expect(turnRequest.messages[0].role).toBe('system');
    expect(turnRequest.messages[0].content).toContain('English Coach');
    expect(turnRequest.messages.map((m) => m.content)).toContain('I went to Paris last year.');

    // 5–6. end + analyse
    const ended = await conversations.end(conversation.id, { activeSeconds: 600 });
    expect(ended.status).toBe('ended');
    expect(ended.durationSec).toBe(600);
    llm.push(JSON.stringify(SAMPLE_ENGLISH_ANALYSIS));
    const analysis = await analyzeConversation({ repos, resolveProvider }, conversation.id);
    if (!analysis.ok) throw new Error(analysis.message);
    expect((await repos.conversations.get(conversation.id))?.status).toBe('analyzed');
    expect(analysis.proposals.memory.every((m) => m.status === 'proposed' && m.source === 'ai')).toBe(true);
    expect(analysis.proposals.flashcards).toHaveLength(2);
    expect(analysis.lessonPlan.focus).toBe(SAMPLE_ENGLISH_ANALYSIS.nextLesson.focus);
    expect(analysis.feedback.decisions).toMatchObject({ 'memory:0': 'pending', 'flashcard:1': 'pending', 'goal:0': 'pending' });

    // 7. edit feedback — original kept
    const edited = {
      ...SAMPLE_ENGLISH_ANALYSIS,
      summary: 'Podróże; główny problem: Present Perfect z "last year". (edytowane)',
      nextLesson: { ...SAMPLE_ENGLISH_ANALYSIS.nextLesson, focus: 'Past Simple: opowieść o Japonii' },
    };
    const afterEdit = await feedbackService.editAnalysis(conversation.id, edited);
    expect(afterEdit.feedback.original.summary).toBe(SAMPLE_ENGLISH_ANALYSIS.summary);
    expect(afterEdit.effective.summary).toContain('(edytowane)');
    expect(afterEdit.lessonPlan?.focus).toBe('Past Simple: opowieść o Japonii');
    await feedbackService.setComment(conversation.id, 'Feedback trafny');

    // 8–9. accept mistake + fact memory and one flashcard, reject preference + other card
    await feedbackService.decide(conversation.id, 'memory:0', 'accepted');
    await feedbackService.decide(conversation.id, 'memory:1', 'accepted');
    await feedbackService.decide(conversation.id, 'memory:2', 'rejected');
    await feedbackService.decide(conversation.id, 'flashcard:0', 'accepted');
    await feedbackService.decide(conversation.id, 'flashcard:1', 'rejected');
    const fb = await feedbackService.get(conversation.id);
    expect(fb?.feedback.decisions['memory:2']).toBe('rejected');
    const cards = await repos.flashcards.list();
    expect(cards.map((c) => c.status).sort()).toEqual(['active', 'rejected']);

    // User forces a topic for the next lesson
    await feedbackService.forceTopics(coach.id, ['Irregular verbs']);

    // Mistake seen again by the user — merged, not duplicated
    const memory = createMemoryService(repos);
    await memory.add({ scope: 'agent', agentId: coach.id, kind: 'mistake', content: 'present perfect z określeniem czasu przeszłego (last year)!' });
    const mistakes = await memory.list({ kinds: ['mistake'], statuses: ['active'] });
    expect(mistakes).toHaveLength(1);
    expect(mistakes[0].occurrences).toBe(2);

    // 10–11. next conversation: context really contains the previous session
    llm.push('Welcome back! Tell me about Japan.');
    const next = await conversations.start(coach.id);
    expect(next.lessonPlan?.id).toBe(analysis.lessonPlan.id);
    expect(next.lessonPlan?.consumedAt).not.toBeNull();
    const openingRequest = llm.requests[llm.requests.length - 1];
    const system = openingRequest.messages[0].content;

    expect(system).toContain('## Plan lekcji');
    expect(system).toContain('Past Simple: opowieść o Japonii'); // edited plan focus
    expect(system).toContain('## Tematy do powtórki');
    expect(system).toContain('Irregular verbs');
    expect(system).toContain('## Powtarzające się błędy');
    expect(system).toContain('Present Perfect z określeniem czasu przeszłego (last year) (×2)');
    expect(system).toContain('Użytkownik lubi podróże'); // accepted global memory
    expect(system).toContain('## Poprzednie sesje');
    expect(system).toContain('(edytowane)'); // edited summary wins
    expect(system).toContain('Feedback trafny');
    expect(system).toContain('Więcej ćwiczeń z czasami proszę');
    expect(system).not.toContain('Woli krótkie korekty'); // rejected suggestion absent
    // Previous transcript is NOT sent — only its summary.
    expect(openingRequest.messages.filter((m) => m.role !== 'system').map((m) => m.content)).not.toContain(
      'I have been to Paris last year',
    );
    expect(next.inspection?.lessonPlanId).toBe(analysis.lessonPlan.id);

    // Activity logged; export works
    expect(await repos.activity.listBetween('2000-01-01', '2100-01-01')).toHaveLength(1);
    const md = conversationToMarkdown({
      conversation: (await repos.conversations.get(conversation.id))!,
      agent: coach,
      messages: await repos.messages.listByConversation(conversation.id),
      feedback: fb?.feedback,
      flashcards: cards,
    });
    expect(md).toContain('(edytowane)');
  });
});
