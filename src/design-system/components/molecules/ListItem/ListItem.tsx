import { useState } from 'react';
import {
  Platform,
  Pressable,
  Text,
  View,
  type BlurEvent,
  type FocusEvent,
  type GestureResponderEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { moleculesM1Glyphs, type MoleculesM1GlyphName } from '../../../icons/glyphs/moleculesM1';
import { useTheme } from '../../../themes/ThemeProvider';
import { getContentRowStyles, resolveContentRowAppearance } from './ListItem.styles';
import type { ContentRowBaseProps, ListItemProps } from './ListItem.types';

/**
 * Keyboard-only focus ring. On web, mouse/touch focus must not show the ring
 * (`:focus-visible` semantics). Native focus only comes from keyboards and
 * switch access, so any focus counts. Same rule as Button / Checkbox.
 */
function isFocusVisible(): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return true;
  const active = document.activeElement;
  if (!active) return true;
  try {
    return active.matches(':focus-visible');
  } catch {
    return true;
  }
}

export interface M1GlyphProps {
  readonly name: MoleculesM1GlyphName;
  /** Colour must come from a theme token. */
  readonly color: string;
  readonly size?: number;
  readonly testID?: string;
}

/**
 * Decorative glyph from icons/glyphs/moleculesM1.ts (e.g. Figma "Icon / chevron"
 * 13:614), rendered with react-native-svg directly until the glyphs are merged
 * into the icon registry — then replace with `<Icon />`. Internal; not exported
 * from the index.
 */
export function M1Glyph({ name, color, size, testID }: M1GlyphProps) {
  const glyph = moleculesM1Glyphs[name];
  const dimension = size ?? glyph.viewBox;
  return (
    <Svg
      width={dimension}
      height={dimension}
      viewBox={`0 0 ${glyph.viewBox} ${glyph.viewBox}`}
      fill="none"
      accessible={false}
      testID={testID}
    >
      {glyph.paths.map((d) => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={glyph.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

const hidden = {
  accessible: false,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
  'aria-hidden': true,
} as const;

/** "Title, description" — discloses the current value (SettingsItem handoff rule). */
export function defaultContentRowLabel(title: string, description?: string): string {
  return description ? `${title}, ${description}` : title;
}

/**
 * Internal row shared by ListItem and SettingsItem — the two Figma components
 * (4:23032, 4:23016) have identical anatomy and tokens. Not exported from the
 * design-system index.
 *
 * Interaction modes:
 * - `onPress` (and no `control`): the whole card is one Pressable, role button.
 * - `control`: the card is a plain container; the control is the only focusable
 *   element, the texts stay readable on their own.
 * - neither: a static, grouped element named "title, description" (no role).
 *
 * Platform notes: react-native-web ignores accessibilityState, so on a
 * pressable row `aria-disabled`, `aria-pressed` (selected) and `aria-current`
 * (`current` prop) are passed as well (DS-QA-09).
 */
export function ContentRow({
  title,
  eyebrow,
  description,
  onPress,
  selected = false,
  current = false,
  disabled = false,
  leading,
  showChevron = false,
  control,
  accessibilityLabel,
  accessibilityHint,
  onFocus,
  onBlur,
  testID,
}: ContentRowBaseProps) {
  const theme = useTheme();
  const styles = getContentRowStyles(theme);
  const [focusVisible, setFocusVisible] = useState(false);
  const [pressed, setPressed] = useState(false);

  const pressable = onPress !== undefined && control === undefined;
  const appearance = resolveContentRowAppearance(
    { selected, disabled, pressed: pressable && pressed, focusVisible: pressable && focusVisible },
    theme,
  );
  const stateStyles = styles.appearances[appearance.key];
  const name = accessibilityLabel ?? defaultContentRowLabel(title, description);

  const content = (
    <>
      {leading !== undefined ? (
        <View style={styles.leading} {...hidden}>
          {leading}
        </View>
      ) : null}
      <View style={styles.texts}>
        {eyebrow ? <Text style={[styles.eyebrow, stateStyles.eyebrow]}>{eyebrow}</Text> : null}
        <Text style={[styles.title, stateStyles.title]}>{title}</Text>
        {description ? <Text style={[styles.description, stateStyles.description]}>{description}</Text> : null}
      </View>
      {control !== undefined ? <View style={styles.control}>{control}</View> : null}
      {showChevron && control === undefined ? (
        <View {...hidden}>
          <M1Glyph
            name="chevron-right"
            color={appearance.chevron}
            size={styles.chevronSize}
            testID={testID ? `${testID}-chevron` : undefined}
          />
        </View>
      ) : null}
    </>
  );

  const containerStyle = [styles.container, stateStyles.container];

  if (!pressable) {
    const grouped = control === undefined;
    return (
      <View
        testID={testID}
        style={containerStyle}
        {...(grouped
          ? {
              accessible: true,
              accessibilityLabel: name,
              accessibilityHint,
              accessibilityState: { disabled, selected },
              'aria-disabled': disabled,
            }
          : null)}
      >
        {content}
      </View>
    );
  }

  const handlePress = (event: GestureResponderEvent) => {
    if (disabled) return;
    onPress?.(event);
  };
  const handleFocus = (event: FocusEvent) => {
    setFocusVisible(isFocusVisible());
    onFocus?.(event);
  };
  const handleBlur = (event: BlurEvent) => {
    setFocusVisible(false);
    onBlur?.(event);
  };

  return (
    <Pressable
      {...(Platform.OS === 'web'
        ? { ...(selected ? { 'aria-pressed': true } : null), ...(current ? { 'aria-current': true } : null) }
        : null)}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, selected }}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={handlePress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={[
        containerStyle,
        appearance.pressed && styles.pressed,
        appearance.focusRing && styles.focusRing,
      ]}
    >
      {content}
    </Pressable>
  );
}

/**
 * Mentorium Forge ListItem — Figma component "ListItem" (4:23032), handoff 4:25491.
 * Eyebrow (category) · title (label) · description (detail) on a card.
 * Pressable when `onPress` is given (role button, 48 dp+). Leading icon, chevron
 * and trailing control are optional slots taken from screen usage (4:23840);
 * the component itself draws none.
 */
export function ListItem(props: ListItemProps) {
  return <ContentRow {...props} />;
}
