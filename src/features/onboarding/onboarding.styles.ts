import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

import { brandAssets } from '../shell/brandAssets';

/** Max content width so forms do not stretch on tablets (pending tablet onboarding design). */
export const ONBOARDING_MAX_WIDTH = 560;

/**
 * Layout from Figma Learning preferences 4:23289 / Agent setup 4:23883:
 * px 20, eyebrow Label Small accent (uppercase), H1 (Lora) title, Body Small
 * secondary description, 12 dp gaps between cards, full-width primary button.
 */
export function createOnboardingStyles(theme: Theme) {
  const c = theme.colors;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.background.default },
    flex: { flex: 1 },
    scroll: {
      flexGrow: 1,
      paddingHorizontal: theme.spacing[20],
      paddingTop: theme.spacing[12],
      paddingBottom: theme.spacing[24],
      alignItems: 'center',
    },
    column: { width: '100%', maxWidth: ONBOARDING_MAX_WIDTH, gap: theme.spacing[12] },
    header: { gap: theme.spacing[4], marginBottom: theme.spacing[4] },
    eyebrow: { ...theme.typography.labelSmall, color: c.action.accent, textTransform: 'uppercase' },
    title: { ...theme.typography.h1, color: c.text.primary },
    description: { ...theme.typography.bodySmall, color: c.text.secondary },
    sectionTitle: { ...theme.typography.titleMedium, color: c.text.primary, marginTop: theme.spacing[8] },
    body: { ...theme.typography.bodySmall, color: c.text.primary },
    muted: { ...theme.typography.bodySmall, color: c.text.secondary },
    success: { ...theme.typography.bodySmall, color: c.status.success },
    chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.spacing[8] },
    actions: { gap: theme.spacing[8], marginTop: theme.spacing[12] },
    // Welcome (4:23274): centred column, mascot 330×337 radius 170, Display Medium title.
    welcome: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center',
      gap: theme.spacing[12],
      paddingHorizontal: theme.spacing[20],
      paddingVertical: theme.spacing[16],
    },
    mascot: {
      width: '100%',
      maxWidth: brandAssets.mentoWelcome.width,
      aspectRatio: brandAssets.mentoWelcome.width / brandAssets.mentoWelcome.height,
    },
    welcomeTitle: { ...theme.typography.displayMedium, color: c.text.primary, textAlign: 'center' },
    welcomeTagline: { ...theme.typography.titleMedium, color: c.action.accent, textAlign: 'center' },
    welcomeBody: { ...theme.typography.bodyMedium, color: c.text.primary, textAlign: 'center' },
    welcomeFootnote: { ...theme.typography.bodySmall, color: c.text.secondary, textAlign: 'center' },
    welcomeButton: { width: '100%', maxWidth: ONBOARDING_MAX_WIDTH },
  });
}

export type OnboardingStyles = ReturnType<typeof createOnboardingStyles>;
const cache = new WeakMap<Theme, OnboardingStyles>();
export function getOnboardingStyles(theme: Theme): OnboardingStyles {
  let styles = cache.get(theme);
  if (!styles) {
    styles = createOnboardingStyles(theme);
    cache.set(theme, styles);
  }
  return styles;
}
