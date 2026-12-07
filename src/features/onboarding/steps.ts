/**
 * Onboarding flow model — pure, unit-tested. Route = `/onboarding/<step>`
 * (`welcome` lives at `/onboarding`).
 */
export const ONBOARDING_STEPS = [
  'welcome',
  'profile',
  'goals',
  'provider',
  'agents',
  'reminders',
  'permissions',
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export type OnboardingHref =
  | '/onboarding'
  | '/onboarding/profile'
  | '/onboarding/goals'
  | '/onboarding/provider'
  | '/onboarding/agents'
  | '/onboarding/reminders'
  | '/onboarding/permissions';

export function stepHref(step: OnboardingStep): OnboardingHref {
  return step === 'welcome' ? '/onboarding' : `/onboarding/${step}`;
}

export function nextStep(step: OnboardingStep): OnboardingStep | null {
  const i = ONBOARDING_STEPS.indexOf(step);
  return ONBOARDING_STEPS[i + 1] ?? null;
}

export function previousStep(step: OnboardingStep): OnboardingStep | null {
  const i = ONBOARDING_STEPS.indexOf(step);
  return i > 0 ? ONBOARDING_STEPS[i - 1] : null;
}

/** Numbered steps exclude the welcome screen: "KROK 1 Z 6" = profile. */
export function stepProgress(step: OnboardingStep): { readonly current: number; readonly total: number } {
  return { current: ONBOARDING_STEPS.indexOf(step), total: ONBOARDING_STEPS.length - 1 };
}

/* ───────────── Learning goals ───────────── */

export const GOAL_OPTIONS = ['Angielski', 'Rozmowy rekrutacyjne (frontend)', '.NET'] as const;
export const MAX_CUSTOM_GOAL_LENGTH = 60;

/** Toggles a goal; keeps option order stable and drops duplicates. */
export function toggleGoal(goals: readonly string[], goal: string): string[] {
  return goals.includes(goal) ? goals.filter((g) => g !== goal) : [...goals, goal];
}

/** Final goal list: chosen options + trimmed custom goal (if any, deduplicated). */
export function composeGoals(selected: readonly string[], custom: string): string[] {
  const extra = custom.trim().slice(0, MAX_CUSTOM_GOAL_LENGTH);
  const result = selected.filter((g) => g.trim().length > 0);
  if (extra.length > 0 && !result.some((g) => g.toLowerCase() === extra.toLowerCase())) result.push(extra);
  return result;
}

/** Splits stored goals back into option selections and the free-text goal. */
export function splitGoals(goals: readonly string[]): { selected: string[]; custom: string } {
  const options: readonly string[] = GOAL_OPTIONS;
  const selected = goals.filter((g) => options.includes(g));
  const custom = goals.find((g) => !options.includes(g)) ?? '';
  return { selected, custom };
}

/* ───────────── Profile ───────────── */

export const MAX_NAME_LENGTH = 40;

export function validateDisplayName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return 'Podaj imię lub pseudonim.';
  if (trimmed.length > MAX_NAME_LENGTH) return `Maksymalnie ${MAX_NAME_LENGTH} znaków.`;
  return null;
}

/* ───────────── Reminders ───────────── */

export const REMINDER_PRESETS = ['07:30', '12:00', '18:00', '20:30'] as const;

/** Normalises 'H:mm' / 'HH:mm' / 'HHmm' to 'HH:mm'; null when invalid. */
export function parseReminderTime(input: string): string | null {
  const match = /^\s*(\d{1,2})[:.]?(\d{2})\s*$/.exec(input);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
