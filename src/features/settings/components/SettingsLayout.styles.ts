import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

/**
 * Screen chrome for the More tab and /settings/* screens.
 * Figma More 4:23563: main content padding 18 × 10 px, 6 px gap between cards,
 * heading stack gap 3 px — snapped to the spacing scale (16 / 8 / 4).
 * Tablet: content column capped at READABLE_MAX_WIDTH (no Figma tablet frame yet — pending design).
 */
export const READABLE_MAX_WIDTH = 720;

export function createSettingsLayoutStyles(theme: Theme) {
  const c = theme.colors;
  const card = theme.components.card;
  return StyleSheet.create({
    flex: { flex: 1, backgroundColor: c.background.default },
    scrollContent: {
      flexGrow: 1,
      alignItems: 'center',
      paddingHorizontal: theme.spacing[16],
      paddingTop: theme.spacing[8],
      paddingBottom: theme.spacing[32],
    },
    column: { width: '100%', maxWidth: READABLE_MAX_WIDTH, gap: theme.spacing[8] },
    heading: { gap: theme.spacing[4], marginBottom: theme.spacing[8] },
    // Figma "MF / Label Small" action.accent.
    eyebrow: { ...theme.typography.labelSmall, color: c.action.accent },
    // Figma "MF / H1" (Lora Bold 32).
    title: { ...theme.typography.h1, color: c.text.primary },
    // Figma "MF / Body Small" text.secondary.
    description: { ...theme.typography.bodySmall, color: c.text.secondary },
    section: {
      gap: theme.spacing[12],
      padding: card.padding,
      borderRadius: card.radius,
      borderWidth: theme.borderWidth.hairline,
      borderColor: card.border,
      backgroundColor: card.fill,
      marginTop: theme.spacing[8],
    },
    sectionPlain: { gap: theme.spacing[8], marginTop: theme.spacing[16] },
    // Figma Preferences 38:3919 card title "Język aplikacji" — MF / Title Medium.
    sectionTitle: { ...theme.typography.titleMedium, color: c.text.primary },
    sectionDescription: { ...theme.typography.bodySmall, color: c.text.secondary },
    notice: { ...theme.typography.bodySmall },
    noticeInfo: { color: c.text.secondary },
    noticeSuccess: { color: c.status.success },
    noticeError: { color: c.status.error },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8], alignItems: 'center' },
    code: { ...theme.typography.code, color: c.text.primary },
  });
}

export type SettingsLayoutStyles = ReturnType<typeof createSettingsLayoutStyles>;

const cache = new WeakMap<Theme, SettingsLayoutStyles>();

export function getSettingsLayoutStyles(theme: Theme): SettingsLayoutStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createSettingsLayoutStyles(theme);
  cache.set(theme, styles);
  return styles;
}
