import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

/** Content column cap on tablets (pending tablet dashboard design, page 11 4:13). */
export const DASHBOARD_MAX_WIDTH = 760;
/** Figma plan check box (13:1801): 23 dp, radius 6 — off-scale, proposed token. */
export const PLAN_CHECK_SIZE = 23;
export const PLAN_CHECK_RADIUS = 6;
export const PLAN_CHECK_ICON = 16;

/**
 * Figma Dashboard 4:23314 / dark 4:23909: px 20, gap 12, plan card radius 20
 * (card tokens) with elevation 8, rows min 43 → 48 dp target.
 */
export function createDashboardStyles(theme: Theme) {
  const c = theme.colors;
  const card = theme.components.card;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background.default },
    scroll: {
      paddingHorizontal: theme.spacing[20],
      paddingTop: theme.spacing[12],
      paddingBottom: theme.spacing[32],
      alignItems: 'center',
    },
    column: { width: '100%', maxWidth: DASHBOARD_MAX_WIDTH, gap: theme.spacing[12] },
    header: { gap: theme.spacing[4] },
    date: { ...theme.typography.labelSmall, color: c.action.accent, textTransform: 'uppercase' },
    greeting: { ...theme.typography.h1, color: c.text.primary },
    subtitle: { ...theme.typography.bodySmall, color: c.text.primary },
    card: {
      backgroundColor: card.fill,
      borderColor: card.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: card.radius,
      padding: card.padding,
      gap: theme.spacing[8],
      boxShadow: theme.elevation[8],
    },
    planHeader: { gap: theme.spacing[4], marginBottom: theme.spacing[4] },
    planTitle: { ...theme.typography.h3, color: c.text.primary },
    planCount: { ...theme.typography.bodySmall, color: c.text.primary },
    planRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing[12],
      minHeight: theme.sizes.touchTarget,
      borderRadius: theme.radius[8],
    },
    planRowPressed: { opacity: theme.opacity.pressed },
    check: {
      width: PLAN_CHECK_SIZE,
      height: PLAN_CHECK_SIZE,
      borderRadius: PLAN_CHECK_RADIUS,
      borderWidth: theme.borderWidth.hairline,
      borderColor: c.action.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkDone: { backgroundColor: c.action.accent },
    planLabel: { ...theme.typography.titleSmall, color: c.text.primary, flex: 1 },
    planMinutes: { ...theme.typography.bodySmall, color: c.text.primary },
    statsRow: { flexDirection: 'row', gap: theme.spacing[12] },
    statCell: { flex: 1, minWidth: 0 },
    sectionTitle: { ...theme.typography.h4, color: c.text.primary, marginTop: theme.spacing[8] },
    stack: { gap: theme.spacing[8] },
    bullet: { ...theme.typography.bodySmall, color: c.text.primary },
    muted: { ...theme.typography.bodySmall, color: c.text.secondary },
  });
}

export type DashboardStyles = ReturnType<typeof createDashboardStyles>;
const cache = new WeakMap<Theme, DashboardStyles>();
export function getDashboardStyles(theme: Theme): DashboardStyles {
  let styles = cache.get(theme);
  if (!styles) {
    styles = createDashboardStyles(theme);
    cache.set(theme, styles);
  }
  return styles;
}
