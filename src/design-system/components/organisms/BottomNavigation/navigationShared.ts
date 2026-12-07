import { Platform } from 'react-native';

import { iconRegistry, type IconName } from '../../../icons/registry';

/** True when `name` is a registered glyph (pending glyphs fall back to label-only). */
export function isRegisteredIcon(name: string | undefined): name is IconName {
  return name !== undefined && Object.prototype.hasOwnProperty.call(iconRegistry, name);
}

/** Keyboard-only focus on web (`:focus-visible`); any focus on native. Same rule as Button. */
export function isFocusVisible(): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return true;
  const active = document.activeElement;
  if (!active) return true;
  try {
    return active.matches(':focus-visible');
  } catch {
    return true;
  }
}
