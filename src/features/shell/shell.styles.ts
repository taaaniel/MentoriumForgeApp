import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

import { brandAssets } from './brandAssets';

export function createShellStyles(theme: Theme) {
  const c = theme.colors;
  return StyleSheet.create({
    bootScreen: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing[12],
      padding: theme.spacing[24],
      backgroundColor: c.background.default,
    },
    bootMark: {
      width: brandAssets.mentoMark.width * 2,
      height: brandAssets.mentoMark.height * 2,
    },
    bootTitle: { ...theme.typography.h1, color: c.text.primary, textAlign: 'center' },
    bootTagline: { ...theme.typography.bodyMedium, color: c.text.secondary, textAlign: 'center' },
    railMark: { width: brandAssets.mentoMark.width, height: brandAssets.mentoMark.height },
    navigationRow: { flexDirection: 'row' },
    tabsRoot: { flex: 1, backgroundColor: c.background.default },
  });
}

export type ShellStyles = ReturnType<typeof createShellStyles>;
const cache = new WeakMap<Theme, ShellStyles>();
export function getShellStyles(theme: Theme): ShellStyles {
  let styles = cache.get(theme);
  if (!styles) {
    styles = createShellStyles(theme);
    cache.set(theme, styles);
  }
  return styles;
}
