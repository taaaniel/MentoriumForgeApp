import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

/** Readable content width on tablets (pending design: no tablet frames for these screens). */
export const CONTENT_MAX_WIDTH = 720;

export function createScreenLayoutStyles(theme: Theme) {
  const c = theme.colors;
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: c.background.default },
    flex: { flex: 1 },
    column: { flex: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
    scrollContent: {
      paddingHorizontal: theme.spacing[20],
      paddingTop: theme.spacing[12],
      paddingBottom: theme.spacing[32],
      gap: theme.spacing[12],
    },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing[12] },
    headerText: { flex: 1, gap: theme.spacing[4] },
    eyebrow: { ...theme.typography.labelSmall, color: c.action.accent, textTransform: 'uppercase' },
    title: { ...theme.typography.h1, color: c.text.primary },
    subtitle: { ...theme.typography.bodySmall, color: c.text.secondary },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing[8],
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
    },
    back: {
      minWidth: theme.sizes.touchTarget,
      minHeight: theme.sizes.touchTarget,
      flexDirection: 'row',
      flexShrink: 1,
      gap: theme.spacing[4],
      alignItems: 'center',
      justifyContent: 'center',
    },
    backArrow: { transform: [{ rotate: '180deg' }] },
    backLabel: { ...theme.typography.labelSmall, color: c.text.primary, flexShrink: 1 },
    topBarText: { flex: 1 },
    topBarTitle: { ...theme.typography.titleLarge, color: c.text.primary },
    topBarSubtitle: { ...theme.typography.caption, color: c.text.secondary },
    section: { ...theme.typography.h4, color: c.text.primary, marginTop: theme.spacing[12] },
    body: { ...theme.typography.bodySmall, color: c.text.primary },
    muted: { ...theme.typography.bodySmall, color: c.text.secondary },
    caption: { ...theme.typography.caption, color: c.text.secondary },
    stack: { gap: theme.spacing[12] },
    stackTight: { gap: theme.spacing[8] },
    bullet: { ...theme.typography.bodySmall, color: c.text.primary },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8], alignItems: 'center' },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing[24], gap: theme.spacing[16] },
  });
}

export type ScreenLayoutStyles = ReturnType<typeof createScreenLayoutStyles>;

const cache = new WeakMap<Theme, ScreenLayoutStyles>();

export function getScreenLayoutStyles(theme: Theme): ScreenLayoutStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createScreenLayoutStyles(theme);
  cache.set(theme, styles);
  return styles;
}
