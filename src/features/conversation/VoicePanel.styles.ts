import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

/** Compact controls in the composer, using the existing voice session colors and typography. */
export function createVoicePanelStyles(theme: Theme) {
  return StyleSheet.create({
    center: { alignItems: 'center', gap: theme.spacing[8] },
    voiceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing[8], alignSelf: 'stretch' },
    voiceStatus: { flexGrow: 1, flexShrink: 1, flexBasis: 105 },
    phase: { ...theme.typography.titleSmall, color: theme.colors.text.primary },
    instructions: { ...theme.typography.caption, color: theme.colors.text.secondary },
    hint: { ...theme.typography.bodySmall, color: theme.colors.text.secondary, textAlign: 'center' },
    draft: { ...theme.typography.bodySmall, color: theme.colors.text.secondary, fontStyle: 'italic' },
    controls: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8], justifyContent: 'center', alignItems: 'center' },
  });
}

export type VoicePanelStyles = ReturnType<typeof createVoicePanelStyles>;
const cache = new WeakMap<Theme, VoicePanelStyles>();
export function getVoicePanelStyles(theme: Theme): VoicePanelStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createVoicePanelStyles(theme);
  cache.set(theme, styles);
  return styles;
}
