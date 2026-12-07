import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Quiet hours are NOT part of the domain contract (profile has no field), so they
 * are persisted in AsyncStorage under `mf.quietHours` as JSON. Reminders whose
 * time falls inside [start, end) are not scheduled. start > end wraps midnight.
 */
export const QUIET_HOURS_KEY = 'mf.quietHours';

export interface QuietHours {
  readonly enabled: boolean;
  /** 'HH:mm' */
  readonly start: string;
  /** 'HH:mm' */
  readonly end: string;
}

export const DEFAULT_QUIET_HOURS: QuietHours = { enabled: false, start: '22:00', end: '07:00' };

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTime(value: string): boolean {
  return TIME_RE.test(value);
}

/** Minutes since midnight, or null for an invalid 'HH:mm'. */
export function timeToMinutes(value: string): number | null {
  const m = TIME_RE.exec(value);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function isInQuietHours(time: string, quiet: QuietHours): boolean {
  if (!quiet.enabled) return false;
  const t = timeToMinutes(time);
  const s = timeToMinutes(quiet.start);
  const e = timeToMinutes(quiet.end);
  if (t === null || s === null || e === null || s === e) return false;
  return s < e ? t >= s && t < e : t >= s || t < e;
}

export function parseQuietHours(raw: string | null): QuietHours {
  if (!raw) return DEFAULT_QUIET_HOURS;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v === 'object' && v !== null) {
      const o = v as Record<string, unknown>;
      if (
        typeof o.enabled === 'boolean' &&
        typeof o.start === 'string' &&
        typeof o.end === 'string' &&
        isValidTime(o.start) &&
        isValidTime(o.end)
      ) {
        return { enabled: o.enabled, start: o.start, end: o.end };
      }
    }
  } catch {
    // fall through to defaults
  }
  return DEFAULT_QUIET_HOURS;
}

export async function loadQuietHours(): Promise<QuietHours> {
  try {
    return parseQuietHours(await AsyncStorage.getItem(QUIET_HOURS_KEY));
  } catch {
    return DEFAULT_QUIET_HOURS;
  }
}

export async function saveQuietHours(value: QuietHours): Promise<void> {
  await AsyncStorage.setItem(QUIET_HOURS_KEY, JSON.stringify(value));
}
