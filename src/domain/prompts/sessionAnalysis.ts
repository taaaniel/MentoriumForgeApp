import type { ChatMessage } from '../../ai/types';
import type { Agent, Conversation, Flashcard, MemoryItem, Message } from '../types';

/**
 * Prompt for post-session analysis. The model must return ONE JSON object that
 * matches `sessionAnalysisSchema` (services/sessionAnalysis.ts). The schema is
 * described with an annotated example because many local models ignore formal
 * JSON Schema but copy shapes reliably.
 */

export const ANALYSIS_JSON_SHAPE = `{
  "summary": "string — 2–4 zdania po polsku",
  "strengths": ["string"],
  "mistakes": [{ "original": "dosłowne słowa użytkownika", "correction": "poprawna wersja", "explanation": "wyjaśnienie po polsku", "topic": "ścieżka tematu 'Dziedzina > Temat > Podtemat', np. Frontend > React > Rendering" }],
  "repeatedMistakes": ["string — to samo brzmienie co w 'Znane błędy', jeśli to ten sam błąd"],
  "knowledgeGaps": ["string"],
  "recommendations": ["string"],
  "flashcards": [{ "front": "string", "back": "string", "type": "basic | reversed | cloze | code", "tags": ["kebab-case"] }],
  "goals": ["string — krótki, mierzalny cel"],
  "memoryUpdates": [{ "kind": "fact | mistake | knowledge | goal | preference | instruction", "scope": "agent | global", "content": "string", "importance": 1 }],
  "nextLesson": { "focus": "string", "topics": ["string"], "notes": "string — wskazówki dla prowadzącego" },
  "scores": { "overall": 0, "details": { "nazwa": 0 } }
}`;

export const ANALYSIS_OUTPUT_RULES = [
  'Zwróć WYŁĄCZNIE jeden obiekt JSON zgodny z kształtem poniżej — bez Markdown, bez ``` i bez tekstu przed/po.',
  'Wszystkie pola są wymagane; puste listy zapisz jako [].',
  'W "mistakes[].topic" zawsze podaj ścieżkę tematu w formacie "Dziedzina > Temat > Podtemat" (2–4 poziomy, bez zdań); w "knowledgeGaps" preferuj tę samą formę ścieżki.',
  '"importance" to liczba całkowita 1–5; "scores" to liczby 0–100.',
  '"scope": "global" tylko dla informacji przydatnych wszystkim agentom (np. fakty o użytkowniku), w pozostałych przypadkach "agent".',
].join('\n- ');

export interface AnalysisPromptInput {
  readonly skillInstructions: string;
  readonly agent: Agent;
  readonly conversation: Conversation;
  readonly messages: readonly Message[];
  readonly knownMistakes: readonly MemoryItem[];
  readonly memory: readonly MemoryItem[];
  readonly existingFlashcards: readonly Flashcard[];
  /** Max characters of transcript (older part is cut). */
  readonly transcriptCharLimit?: number;
}

function bullet(lines: readonly string[], empty = '(brak)'): string {
  return lines.length === 0 ? empty : lines.map((l) => `- ${l}`).join('\n');
}

export function formatTranscript(messages: readonly Message[], charLimit: number): string {
  const lines = messages
    .filter((m) => m.status === 'complete' && m.role !== 'system' && m.content.trim() !== '')
    .map((m) => {
      const who = m.role === 'user' ? 'UŻYTKOWNIK' : 'AGENT';
      const comment = m.userComment ? `\n  (komentarz użytkownika: ${m.userComment})` : '';
      return `[${who}] ${m.content.trim()}${comment}`;
    });
  let text = lines.join('\n');
  if (text.length > charLimit) text = `[…początek transkrypcji pominięto…]\n${text.slice(text.length - charLimit)}`;
  return text;
}

export function buildAnalysisMessages(input: AnalysisPromptInput): ChatMessage[] {
  const { agent, conversation } = input;
  const system = [
    input.skillInstructions.trim(),
    `## Format odpowiedzi\n- ${ANALYSIS_OUTPUT_RULES}\n\n${ANALYSIS_JSON_SHAPE}`,
    `## Kontekst agenta\n- Agent: ${agent.name} (${agent.templateId})\n- Język sesji: ${agent.language}\n- Poziom: ${agent.difficulty}\n- Cele: ${agent.goals.join('; ') || '(brak)'}\n- Zasady oceniania: ${agent.gradingRules.replace(/\n/g, ' ') || '(brak)'}`,
  ].join('\n\n');

  const user = [
    `## Sesja\n- Tytuł: ${conversation.title}\n- Tryb: ${conversation.mode}\n- Czas: ${Math.round(conversation.durationSec / 60)} min`,
    conversation.userComment ? `## Komentarz użytkownika do sesji\n${conversation.userComment}` : '',
    `## Znane błędy (pamięć)\n${bullet(input.knownMistakes.map((m) => `${m.content} (×${m.occurrences})`))}`,
    `## Pamięć (nie proponuj duplikatów)\n${bullet(input.memory.slice(0, 40).map((m) => `[${m.kind}] ${m.content}`))}`,
    `## Istniejące fiszki (nie duplikuj)\n${bullet(input.existingFlashcards.slice(0, 60).map((c) => c.front))}`,
    `## Transkrypcja\n${formatTranscript(input.messages, input.transcriptCharLimit ?? 40_000)}`,
    'Zwróć teraz obiekt JSON z analizą tej sesji.',
  ]
    .filter((p) => p !== '')
    .join('\n\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

export function buildRepairMessages(original: readonly ChatMessage[], rawResponse: string, problems: readonly string[]): ChatMessage[] {
  return [
    ...original,
    { role: 'assistant', content: rawResponse.slice(0, 20_000) },
    {
      role: 'user',
      content: `Twoja odpowiedź nie jest poprawnym obiektem JSON zgodnym z wymaganym kształtem.\nProblemy:\n${bullet(problems.slice(0, 15))}\n\nZwróć poprawiony, kompletny obiekt JSON — wyłącznie JSON, bez komentarzy i bez \`\`\`.`,
    },
  ];
}
