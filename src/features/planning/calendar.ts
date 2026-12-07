import type { ActivityEntry } from '@/domain';

export const WEEKDAYS_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'] as const;

const MONTHS_NOMINATIVE = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
];
const MONTHS_GENITIVE = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
];

export interface MonthRef {
  readonly year: number;
  /** 0-based. */
  readonly month: number;
}

export function monthLabel({ year, month }: MonthRef): string {
  return `${MONTHS_NOMINATIVE[month]} ${year}`;
}

/** 'YYYY-MM-DD' → '14 stycznia'. */
export function dayLabel(day: string): string {
  return `${Number(day.slice(8, 10))} ${MONTHS_GENITIVE[Number(day.slice(5, 7)) - 1]}`;
}

export function shiftMonth(ref: MonthRef, delta: number): MonthRef {
  const index = ref.year * 12 + ref.month + delta;
  return { year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function toDay(year: number, month: number, date: number): string {
  return `${year}-${pad(month + 1)}-${pad(date)}`;
}

export function monthBounds({ year, month }: MonthRef): { from: string; to: string } {
  const last = new Date(year, month + 1, 0).getDate();
  return { from: toDay(year, month, 1), to: toDay(year, month, last) };
}

/** Monday-first weeks; leading/trailing blanks are null. */
export function buildMonthGrid({ year, month }: MonthRef): (string | null)[][] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toDay(year, month, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function activeDaySet(entries: readonly ActivityEntry[]): Set<string> {
  return new Set(entries.filter((e) => e.minutes > 0 || e.type !== 'conversation').map((e) => e.day));
}

export function entriesOnDay(entries: readonly ActivityEntry[], day: string): ActivityEntry[] {
  return entries.filter((e) => e.day === day).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
