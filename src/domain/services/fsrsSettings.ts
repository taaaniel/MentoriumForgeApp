import type { SrsSettings } from '../types';
import { DomainError } from './common';

/**
 * SRS settings defaults and validation. Pure (no ts-fsrs import) so the data
 * layer can use the defaults without loading the scheduler.
 */

export const DEFAULT_SRS_SETTINGS: SrsSettings = {
  desiredRetention: 0.9,
  dailyNewLimit: 20,
  dailyReviewLimit: 200,
  maximumIntervalDays: 36_500,
  updatedAt: null,
};

export const SRS_SETTINGS_BOUNDS = {
  desiredRetention: { min: 0.7, max: 0.99 },
  dailyNewLimit: { min: 0, max: 9_999 },
  dailyReviewLimit: { min: 0, max: 99_999 },
  maximumIntervalDays: { min: 1, max: 36_500 },
} as const;

export type SrsSettingsPatch = Partial<Omit<SrsSettings, 'updatedAt'>>;

/** Throws DomainError('validation') for out-of-range values; returns the patch unchanged otherwise. */
export function validateSrsSettingsPatch(patch: SrsSettingsPatch): SrsSettingsPatch {
  const problems: string[] = [];
  const { desiredRetention, dailyNewLimit, dailyReviewLimit, maximumIntervalDays } = patch;
  const b = SRS_SETTINGS_BOUNDS;
  if (desiredRetention !== undefined) {
    if (!Number.isFinite(desiredRetention) || desiredRetention < b.desiredRetention.min || desiredRetention > b.desiredRetention.max) {
      problems.push(`desiredRetention musi być w zakresie ${b.desiredRetention.min}–${b.desiredRetention.max}`);
    }
  }
  const checkInt = (name: string, value: number | undefined, min: number, max: number) => {
    if (value === undefined) return;
    if (!Number.isInteger(value) || value < min || value > max) problems.push(`${name} musi być liczbą całkowitą ${min}–${max}`);
  };
  checkInt('dailyNewLimit', dailyNewLimit, b.dailyNewLimit.min, b.dailyNewLimit.max);
  checkInt('dailyReviewLimit', dailyReviewLimit, b.dailyReviewLimit.min, b.dailyReviewLimit.max);
  checkInt('maximumIntervalDays', maximumIntervalDays, b.maximumIntervalDays.min, b.maximumIntervalDays.max);
  if (problems.length > 0) throw new DomainError('validation', problems.join('; '));
  return patch;
}
