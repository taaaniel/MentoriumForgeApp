import type { Goal, GoalHorizon } from '@/domain';

export interface GoalFormValues {
  readonly title: string;
  readonly description: string;
  readonly horizon: GoalHorizon;
  /** 'YYYY-MM-DD' or ''. */
  readonly dueDate: string;
}

export type GoalFormErrors = Partial<Record<'title' | 'dueDate', string>>;

/** Strict 'YYYY-MM-DD' (real calendar date). */
export function isValidDay(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

export function validateGoal(
  v: GoalFormValues,
  messages: { title: string; dueDate: string },
): { errors: GoalFormErrors; value: { title: string; description: string; horizon: GoalHorizon; dueDate: string | null } | null } {
  const errors: GoalFormErrors = {};
  const title = v.title.trim();
  if (!title) errors.title = messages.title;
  const due = v.dueDate.trim();
  if (due && !isValidDay(due)) errors.dueDate = messages.dueDate;
  if (Object.keys(errors).length > 0) return { errors, value: null };
  return {
    errors,
    value: { title, description: v.description.trim(), horizon: v.horizon, dueDate: due ? `${due}T12:00:00.000Z` : null },
  };
}

/** 'YYYY-MM-DD' of a stored due date (first 10 chars of the ISO string), '' when none. */
export function dueDay(goal: Pick<Goal, 'dueDate'>): string {
  return goal.dueDate ? goal.dueDate.slice(0, 10) : '';
}

export interface GoalGroups {
  readonly proposed: Goal[];
  readonly active: Goal[];
  readonly done: Goal[];
  readonly archived: Goal[];
}

const byDue = (a: Goal, b: Goal) =>
  (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || b.createdAt.localeCompare(a.createdAt);

/** Groups by status; active goals sort by due date (undated last), short horizon first. */
export function groupGoals(goals: readonly Goal[]): GoalGroups {
  const pick = (s: Goal['status']) => goals.filter((g) => g.status === s);
  return {
    proposed: pick('proposed').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    active: pick('active').sort((a, b) => (a.horizon === b.horizon ? byDue(a, b) : a.horizon === 'short' ? -1 : 1)),
    done: pick('done').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    archived: pick('archived').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  };
}

/** Whole days from `today` ('YYYY-MM-DD') to the due date; negative = overdue; null = no date. */
export function daysUntilDue(goal: Pick<Goal, 'dueDate'>, today: string): number | null {
  if (!goal.dueDate) return null;
  const a = Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)));
  const b = Date.UTC(Number(goal.dueDate.slice(0, 4)), Number(goal.dueDate.slice(5, 7)) - 1, Number(goal.dueDate.slice(8, 10)));
  return Math.round((b - a) / 86_400_000);
}
