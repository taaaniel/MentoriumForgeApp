import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

/** Tokens-only styles shared by planning screens (see Figma Calendar 13:2173, Progress 13:1970). */
export const BAR_HEIGHT = 12;
export const CALENDAR_CELL_HEIGHT = 48;
const MARKER_SIZE = 6;

export function createPlanningStyles(theme: Theme) {
  const c = theme.colors;
  const card = theme.components.card;
  return StyleSheet.create({
    stack: { gap: theme.spacing[8] },
    sectionTitle: { ...theme.typography.h3, color: c.text.primary, marginTop: theme.spacing[16] },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] },
    rowCenter: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[8] },
    flex: { flex: 1 },
    fieldLabel: { ...theme.typography.labelMedium, color: c.text.primary },
    helper: { ...theme.typography.bodySmall, color: c.text.secondary },
    error: { ...theme.typography.bodySmall, color: c.status.error },
    card: {
      gap: theme.spacing[12],
      padding: card.padding,
      borderRadius: card.radius,
      borderWidth: theme.borderWidth.hairline,
      borderColor: card.border,
      backgroundColor: card.fill,
    },
    // Calendar (Figma 13:2173): month nav · weekday headers · 7-column grid · selected-day list.
    monthNav: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[8] },
    monthLabel: { ...theme.typography.titleMedium, color: c.text.primary, flex: 1, textAlign: 'center' },
    weekRow: { flexDirection: 'row', gap: 1 },
    weekday: { ...theme.typography.caption, color: c.text.primary, flex: 1, textAlign: 'center' },
    cell: { flex: 1, height: CALENDAR_CELL_HEIGHT, alignItems: 'center', justifyContent: 'center' },
    dayBubble: {
      minWidth: theme.spacing[40],
      height: theme.spacing[40],
      borderRadius: theme.radius[24],
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayBubbleToday: { backgroundColor: c.action.primary },
    dayBubbleSelected: { borderWidth: theme.borderWidth.hairline, borderColor: c.action.accent },
    dayText: { ...theme.typography.labelMedium, color: c.text.primary },
    dayTextToday: { color: c.text.onAction },
    marker: {
      position: 'absolute',
      bottom: 2,
      width: MARKER_SIZE,
      height: MARKER_SIZE,
      borderRadius: MARKER_SIZE / 2,
      backgroundColor: c.action.accent,
    },
    selectedTitle: { ...theme.typography.h3, color: c.text.primary, flex: 1 },
    // Stats bars
    barRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[8], minHeight: theme.spacing[24] },
    barDay: { ...theme.typography.caption, color: c.text.secondary, width: theme.spacing[48] },
    barTrack: {
      flex: 1,
      height: BAR_HEIGHT,
      borderRadius: BAR_HEIGHT / 2,
      backgroundColor: c.surface.soft,
      overflow: 'hidden',
    },
    barFill: { height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, backgroundColor: c.action.accent },
    barValue: { ...theme.typography.caption, color: c.text.primary, width: theme.spacing[48], textAlign: 'right' },
    statCell: { flexGrow: 1, flexBasis: '45%' },
  });
}

export type PlanningStyles = ReturnType<typeof createPlanningStyles>;
const cache = new WeakMap<Theme, PlanningStyles>();
export function getPlanningStyles(theme: Theme): PlanningStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const s = createPlanningStyles(theme);
  cache.set(theme, s);
  return s;
}
