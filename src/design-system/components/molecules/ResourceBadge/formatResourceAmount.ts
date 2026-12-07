/**
 * Polish digit-group separator. Figma shows "1 250" (City 13:1900). A no-break
 * space keeps the amount on one line, matching the Figma `whitespace-nowrap`.
 */
export const THOUSANDS_SEPARATOR = ' ';

/**
 * Deterministic integer formatter, independent of the device locale and of
 * Intl availability (Hermes builds without full ICU, and Intl "pl-PL" does not
 * group four-digit numbers, whereas Figma does: "1 250").
 *
 * - Fractions are truncated toward zero (resources are whole units).
 * - Negative values keep a leading hyphen-minus; -0 prints "0".
 * - Non-finite input prints "0"; values beyond MAX_SAFE_INTEGER are clamped.
 */
export function formatResourceAmount(amount: number, separator: string = THOUSANDS_SEPARATOR): string {
  if (!Number.isFinite(amount)) return '0';
  const whole = Math.trunc(amount);
  const magnitude = Math.min(Math.abs(whole), Number.MAX_SAFE_INTEGER);
  const digits = String(magnitude).replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return whole < 0 ? `-${digits}` : digits;
}
