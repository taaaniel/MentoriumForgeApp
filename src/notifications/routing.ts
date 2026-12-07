import type { Href } from 'expo-router';

/** Where a tapped reminder goes: agent habits → conversation start, flashcard habits → Nauka. */
export function reminderTarget(data: unknown): Href | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as { kind?: unknown; agentId?: unknown; habitKind?: unknown };
  if (d.kind !== 'habit-reminder') return null;
  if (typeof d.agentId === 'string' && d.agentId) {
    return { pathname: '/conversation/start', params: { agentId: d.agentId } } as Href;
  }
  return '/learn' as Href;
}
