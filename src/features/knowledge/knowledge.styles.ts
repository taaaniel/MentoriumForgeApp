import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

const INDENT = 16;
const BAR_WIDTH_MIN = 96;

export function createKnowledgeStyles(theme: Theme) {
  const c = theme.colors;
  const card = theme.components.card;
  return StyleSheet.create({
    sectionTitle: { ...theme.typography.h3, color: c.text.primary, marginTop: theme.spacing[16] },
    stack: { gap: theme.spacing[8] },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: theme.spacing[48],
      gap: theme.spacing[8],
      padding: theme.spacing[8],
      borderRadius: theme.radius[16],
      borderWidth: theme.borderWidth.hairline,
      borderColor: card.border,
      backgroundColor: card.fill,
    },
    rowPressed: { backgroundColor: c.surface.soft },
    toggle: {
      width: theme.spacing[48],
      height: theme.spacing[48],
      alignItems: 'center',
      justifyContent: 'center',
    },
    toggleOpen: { transform: [{ rotate: '90deg' }] },
    togglePlaceholder: { width: theme.spacing[48] },
    rowBody: { flex: 1, gap: theme.spacing[4], minHeight: theme.spacing[48], justifyContent: 'center' },
    rowHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[8] },
    name: { ...theme.typography.titleSmall, color: c.text.primary, flex: 1 },
    percent: { ...theme.typography.labelSmall, color: c.text.secondary },
    bar: { minWidth: BAR_WIDTH_MIN },
    meta: { ...theme.typography.caption, color: c.text.secondary },
    indent: { width: INDENT },
    card: {
      gap: theme.spacing[12],
      padding: card.padding,
      borderRadius: card.radius,
      borderWidth: theme.borderWidth.hairline,
      borderColor: card.border,
      backgroundColor: card.fill,
    },
    cardTitle: { ...theme.typography.titleMedium, color: c.text.primary },
    body: { ...theme.typography.bodyMedium, color: c.text.primary },
    bodySmall: { ...theme.typography.bodySmall, color: c.text.secondary },
    error: { ...theme.typography.bodySmall, color: c.status.error },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8], alignItems: 'center' },
  });
}

export type KnowledgeStyles = ReturnType<typeof createKnowledgeStyles>;

const cache = new WeakMap<Theme, KnowledgeStyles>();

export function getKnowledgeStyles(theme: Theme): KnowledgeStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const created = createKnowledgeStyles(theme);
  cache.set(theme, created);
  return created;
}
