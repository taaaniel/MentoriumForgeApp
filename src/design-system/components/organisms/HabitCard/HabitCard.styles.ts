import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import { createGoalCardStyles } from '../GoalCard/GoalCard.styles';

/**
 * Figma HabitCard (4:22984) has the same anatomy and tokens as GoalCard
 * (4:22980): eyebrow · title · description on the card surface.
 */
export function createHabitCardStyles(theme: Theme) {
  return StyleSheet.create({
    ...createGoalCardStyles(theme),
    toggle: { alignSelf: 'stretch' },
  });
}

export type HabitCardStyles = ReturnType<typeof createHabitCardStyles>;

const cache = new WeakMap<Theme, HabitCardStyles>();

export function getHabitCardStyles(theme: Theme): HabitCardStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createHabitCardStyles(theme);
  cache.set(theme, styles);
  return styles;
}
