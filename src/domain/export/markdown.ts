import type { Agent, Conversation, Flashcard, LessonPlan, Message, SessionAnalysis, SessionFeedback } from '../types';

/**
 * Obsidian-compatible Markdown note for a conversation. Pure function.
 * YAML front matter values are emitted as JSON strings/numbers, which are
 * valid YAML scalars (safe for quotes, colons and newlines).
 */

export interface ConversationExportInput {
  readonly conversation: Conversation;
  readonly agent: Pick<Agent, 'name' | 'templateId'>;
  readonly messages: readonly Message[];
  readonly feedback?: SessionFeedback | null;
  readonly lessonPlan?: LessonPlan | null;
  readonly flashcards?: readonly Flashcard[];
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function tagify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min ${s} s` : `${s} s`;
}

/** Quotes every line so multi-line content stays inside the callout/quote. */
function quote(text: string): string {
  return text
    .trim()
    .split('\n')
    .map((l) => `> ${l}`)
    .join('\n');
}

function list(items: readonly string[]): string {
  return items.length === 0 ? '_brak_' : items.map((i) => `- ${i}`).join('\n');
}

export function safeNoteFileName(conversation: Conversation): string {
  const day = conversation.startedAt.slice(0, 10);
  const title = conversation.title.replace(/[\\/:*?"<>|#^[\]]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return `${day} ${title || 'Rozmowa'}.md`;
}

export function conversationToMarkdown(input: ConversationExportInput): string {
  const { conversation, agent, messages } = input;
  const feedback = input.feedback ?? null;
  const analysis: SessionAnalysis | null = feedback ? (feedback.edited ?? feedback.original) : null;

  const tags = Array.from(
    new Set(['mentorium', tagify(agent.templateId), tagify(conversation.mode), ...(analysis?.flashcards.flatMap((f) => f.tags.map(tagify)) ?? [])]),
  ).filter((t) => t !== '');

  const front: string[] = [
    '---',
    `title: ${yamlString(conversation.title)}`,
    `agent: ${yamlString(agent.name)}`,
    `date: ${yamlString(conversation.startedAt)}`,
    `ended: ${conversation.endedAt ? yamlString(conversation.endedAt) : 'null'}`,
    `duration_sec: ${conversation.durationSec}`,
    `duration: ${yamlString(formatDuration(conversation.durationSec))}`,
    `mode: ${yamlString(conversation.mode)}`,
    `status: ${yamlString(conversation.status)}`,
    'tags:',
    ...tags.map((t) => `  - ${yamlString(t)}`),
  ];
  if (analysis) {
    front.push(`score: ${analysis.scores.overall}`, 'scores:');
    front.push(`  overall: ${analysis.scores.overall}`);
    for (const [k, v] of Object.entries(analysis.scores.details)) front.push(`  ${yamlString(k)}: ${v}`);
    front.push(`feedback_edited: ${feedback?.edited ? 'true' : 'false'}`);
  }
  front.push('---');

  const out: string[] = [front.join('\n'), `# ${conversation.title}`];
  out.push(`**Agent:** ${agent.name} · **Tryb:** ${conversation.mode} · **Czas:** ${formatDuration(conversation.durationSec)}`);

  if (analysis) {
    out.push(`## Podsumowanie\n${analysis.summary}`);
    if (analysis.strengths.length > 0) out.push(`## Mocne strony\n${list(analysis.strengths)}`);
    out.push(
      `## Błędy\n${
        analysis.mistakes.length === 0
          ? '_brak_'
          : analysis.mistakes
              .map((m) => `- ~~${m.original}~~ → **${m.correction}**${m.topic ? ` _(${m.topic})_` : ''}\n  - ${m.explanation}`)
              .join('\n')
      }`,
    );
    if (analysis.repeatedMistakes.length > 0) out.push(`### Powtarzające się błędy\n${list(analysis.repeatedMistakes)}`);
    if (analysis.knowledgeGaps.length > 0) out.push(`## Luki w wiedzy\n${list(analysis.knowledgeGaps)}`);
    const details = Object.entries(analysis.scores.details)
      .map(([k, v]) => `- ${k}: ${v}`)
      .join('\n');
    out.push(`## Feedback${feedback?.edited ? ' (edytowany)' : ''}\n**Wynik:** ${analysis.scores.overall}/100${details ? `\n${details}` : ''}`);
    out.push(`## Rekomendacje\n${list(analysis.recommendations)}`);
  }

  const comments: string[] = [];
  if (conversation.userComment) comments.push(`- Sesja: ${conversation.userComment}`);
  if (feedback?.userComment) comments.push(`- Feedback: ${feedback.userComment}`);
  for (const m of messages) {
    if (m.userComment) {
      const excerpt = m.content.length > 60 ? `${m.content.slice(0, 60)}…` : m.content;
      comments.push(`- Do „${excerpt.replace(/\n/g, ' ')}”: ${m.userComment}`);
    }
  }
  if (comments.length > 0) out.push(`## Komentarze użytkownika\n${comments.join('\n')}`);

  const plan = input.lessonPlan ?? null;
  const nextLesson = plan
    ? { focus: plan.focus, topics: plan.topics, notes: plan.notes, forced: plan.forcedTopics }
    : analysis
      ? { focus: analysis.nextLesson.focus, topics: analysis.nextLesson.topics, notes: analysis.nextLesson.notes, forced: [] as readonly string[] }
      : null;
  if (nextLesson) {
    const lines = [`**Focus:** ${nextLesson.focus}`, `**Tematy:**\n${list(nextLesson.topics)}`];
    if (nextLesson.forced.length > 0) lines.push(`**Do powtórki (wymuszone):**\n${list(nextLesson.forced)}`);
    if (nextLesson.notes.trim()) lines.push(`**Notatki:** ${nextLesson.notes.trim()}`);
    out.push(`## Plan następnej lekcji\n${lines.join('\n\n')}`);
  }

  const cards = input.flashcards ?? [];
  if (cards.length > 0) {
    out.push(
      `## Fiszki\n${cards
        .map((c) => `- **${c.front.replace(/\n/g, ' ')}** :: ${c.back.replace(/\n/g, ' ')} _(${c.status})_`)
        .join('\n')}`,
    );
  }

  const transcript = messages
    .filter((m) => m.role !== 'system' && m.content.trim() !== '')
    .map((m) => {
      const who = m.role === 'user' ? 'Ty' : agent.name;
      const status = m.status === 'complete' ? '' : ` _(${m.status})_`;
      return `**${who}:**${status}\n${quote(m.content)}`;
    })
    .join('\n\n');
  out.push(`## Transkrypcja\n${transcript || '_brak wiadomości_'}`);

  return `${out.join('\n\n')}\n`;
}
