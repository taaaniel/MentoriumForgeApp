import type { PressableProps } from 'react-native';

type OwnedPressableProps =
  | 'children'
  | 'style'
  | 'onPress'
  | 'accessibilityLabel'
  | 'accessibilityState'
  | 'accessibilityRole'
  | 'aria-label'
  | 'aria-selected'
  | 'testID';

/** Filter chip. Figma component set "Chip" (4:22966): State Default / Selected. */
export interface ChipProps extends Omit<PressableProps, OwnedPressableProps> {
  /** Short visible label and default accessible name. */
  readonly label: string;
  /** Controlled selection state (Figma "Selected" 4:22963). @default false */
  readonly selected?: boolean;
  readonly onPress?: PressableProps['onPress'];
  /** Overrides the accessible name; defaults to `label`. */
  readonly accessibilityLabel?: string;
  /** Documentation/QA only: forces the focused visual (no Figma variant; reuses the Button focus ring). */
  readonly previewState?: 'focused';
  readonly testID?: string;
}

export interface ChipAppearanceInput {
  readonly selected: boolean;
  /** Keyboard focus (focus-visible on web, any focus on native) or forced preview. */
  readonly focused: boolean;
}
