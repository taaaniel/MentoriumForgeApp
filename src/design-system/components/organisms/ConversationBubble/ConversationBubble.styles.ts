import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { ConversationBubbleColors, ConversationSpeaker } from './ConversationBubble.types';

/**
 * Figma ConversationBubble (4:23045): 16/12 padding, radius 16, gap 8, width 290 of
 * a 390 frame (≈ 75 %; we cap at 85 % so long Polish words still wrap well).
 * Agent → surface/soft + action/accent name + text/primary body.
 * Learner → navigation/base + text/onTeal for both lines.
 */
export const BUBBLE_MAX_WIDTH = '85%';

export function resolveConversationBubbleColors(speaker: ConversationSpeaker, theme: Theme): ConversationBubbleColors {
  const c = theme.colors;
  if (speaker === 'learner') {
    return { background: c.navigation.base, speaker: c.text.onTeal, message: c.text.onTeal, meta: c.text.onTeal };
  }
  return { background: c.surface.soft, speaker: c.action.accent, message: c.text.primary, meta: c.text.secondary };
}

export function createConversationBubbleStyles(theme: Theme) {
  return StyleSheet.create({
    row: {
      width: '100%',
      flexDirection: 'row',
    },
    rowAgent: { justifyContent: 'flex-start' },
    rowLearner: { justifyContent: 'flex-end' },
    bubble: {
      maxWidth: BUBBLE_MAX_WIDTH,
      paddingHorizontal: theme.spacing[16],
      paddingVertical: theme.spacing[12],
      borderRadius: theme.radius[16],
      gap: theme.spacing[8],
    },
    content: {
      gap: theme.spacing[8],
    },
    speaker: {
      ...theme.typography.labelSmall,
    },
    message: {
      ...theme.typography.bodySmall,
    },
    meta: {
      ...theme.typography.caption,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing[8],
    },
  });
}

export type ConversationBubbleStyles = ReturnType<typeof createConversationBubbleStyles>;

const cache = new WeakMap<Theme, ConversationBubbleStyles>();

export function getConversationBubbleStyles(theme: Theme): ConversationBubbleStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createConversationBubbleStyles(theme);
  cache.set(theme, styles);
  return styles;
}
