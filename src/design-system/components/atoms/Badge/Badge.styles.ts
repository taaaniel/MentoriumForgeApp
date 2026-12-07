import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { BadgeStatus } from './Badge.types';

/** Corner radius used by Badge 4:22939 (10); not in the radius scale — proposed token. */
export const BADGE_RADIUS = 10;

/**
 * Pure mapping from status to the marker colour.
 * Figma 4:22924–4:22936: info/success/warning/error use status roles;
 * offline uses action/accent.
 */
export function resolveBadgeMarkerColor(status: BadgeStatus, theme: Theme): string {
  const c = theme.colors;
  switch (status) {
    case 'success':
      return c.status.success;
    case 'warning':
      return c.status.warning;
    case 'error':
      return c.status.error;
    case 'offline':
      return c.action.accent;
    case 'info':
    default:
      return c.status.info;
  }
}

/**
 * Pure style factory. Container/label tokens from the Badge set (4:22939):
 * fill surface/soft, border border/subtle, label text/primary (MF / Label Small),
 * marker "•" in MF / Label Medium.
 */
export function createBadgeStyles(theme: Theme) {
  const base = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      maxWidth: '100%',
      gap: theme.spacing[8],
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
      borderRadius: BADGE_RADIUS,
      borderWidth: theme.borderWidth.hairline,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.soft,
    },
    marker: {
      ...theme.typography.labelMedium,
    },
    label: {
      ...theme.typography.labelSmall,
      color: theme.colors.text.primary,
      flexShrink: 1,
    },
    // Web only: carries a custom accessible name as screen-reader-only text (DS-QA-08).
    visuallyHidden: {
      position: 'absolute',
      width: 1,
      height: 1,
      margin: -1,
      overflow: 'hidden',
      opacity: 0,
    },
  });
  const markers = StyleSheet.create({
    info: { color: resolveBadgeMarkerColor('info', theme) },
    success: { color: resolveBadgeMarkerColor('success', theme) },
    warning: { color: resolveBadgeMarkerColor('warning', theme) },
    error: { color: resolveBadgeMarkerColor('error', theme) },
    offline: { color: resolveBadgeMarkerColor('offline', theme) },
  } satisfies Record<BadgeStatus, { color: string }>);
  return { ...base, markers };
}

export type BadgeStyles = ReturnType<typeof createBadgeStyles>;

const cache = new WeakMap<Theme, BadgeStyles>();

export function getBadgeStyles(theme: Theme): BadgeStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createBadgeStyles(theme);
  cache.set(theme, styles);
  return styles;
}
