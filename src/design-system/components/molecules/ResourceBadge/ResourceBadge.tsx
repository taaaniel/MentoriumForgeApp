import { Image, Platform, Text, View } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { formatResourceAmount } from './formatResourceAmount';
import { getResourceBadgeStyles, RESOURCE_GLYPHS } from './ResourceBadge.styles';
import type { ResourceBadgeProps, ResourceKind } from './ResourceBadge.types';

/**
 * Default Polish resource names. Only "Mosiądz" appears in Figma (4:23031);
 * the others are provisional copy pending content review.
 */
export const RESOURCE_NAMES_PL: Readonly<Record<ResourceKind, string>> = {
  brass: 'Mosiądz',
  crystal: 'Kryształ',
  parchment: 'Pergamin',
  fire: 'Ogień',
};

export const RESOURCE_BADGE_DEFAULT_EYEBROW = 'Zasób';

/**
 * Mentorium Forge ResourceBadge — Figma component "ResourceBadge" (4:23028),
 * handoff 4:25473; tile layout from City "Resource balance" (13:1894).
 *
 * Not interactive. One accessibility element named "<name>: <amount>", so the
 * resource is never identified by its glyph or colour alone (handoff rule).
 * Glyphs are decorative raster pictograms (see src/design-system/assets/moleculesM2.ts).
 *
 * Platform notes: web gets `role="group"` so the aria-label is exposed.
 */
export function ResourceBadge({
  resource,
  amount,
  name,
  eyebrow = RESOURCE_BADGE_DEFAULT_EYEBROW,
  variant = 'tile',
  accessibilityLabel,
  testID,
}: ResourceBadgeProps) {
  const theme = useTheme();
  const styles = getResourceBadgeStyles(theme);
  const resourceName = name ?? RESOURCE_NAMES_PL[resource];
  const formatted = formatResourceAmount(amount);
  const glyph = RESOURCE_GLYPHS[resource];
  const isTile = variant === 'tile';

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={accessibilityLabel ?? `${resourceName}: ${formatted}`}
      role={Platform.OS === 'web' ? 'group' : undefined}
      style={[styles.shell, isTile ? styles.tile : styles.card]}
    >
      {isTile ? (
        <>
          <Image
            source={glyph.source}
            style={{ width: glyph.size, height: glyph.size }}
            accessible={false}
            aria-hidden
            testID={testID ? `${testID}-glyph` : undefined}
          />
          <Text aria-hidden style={[styles.amount, styles.tileAmount]}>
            {formatted}
          </Text>
        </>
      ) : (
        <>
          <Text aria-hidden style={styles.eyebrow}>
            {eyebrow}
          </Text>
          <Text aria-hidden style={styles.amount}>
            {formatted}
          </Text>
          <Text aria-hidden style={styles.name}>
            {resourceName}
          </Text>
        </>
      )}
    </View>
  );
}
