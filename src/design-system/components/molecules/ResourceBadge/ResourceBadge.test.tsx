import type { ReactElement, ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { formatResourceAmount, THOUSANDS_SEPARATOR } from './formatResourceAmount';
import { ResourceBadge, RESOURCE_NAMES_PL } from './ResourceBadge';
import { createResourceBadgeStyles, resolveResourceBadgeColors } from './ResourceBadge.styles';
import type { ResourceKind } from './ResourceBadge.types';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderBadge = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });
const hidden = { includeHiddenElements: true } as const;
const nb = THOUSANDS_SEPARATOR;

describe('formatResourceAmount', () => {
  it.each([
    [0, '0'],
    [7, '7'],
    [340, '340'],
    [999, '999'],
    [1250, `1${nb}250`],
    [12500, `12${nb}500`],
    [999999, `999${nb}999`],
    [1000000, `1${nb}000${nb}000`],
    [1234567890, `1${nb}234${nb}567${nb}890`],
  ])('formats %d as %j', (input, expected) => {
    expect(formatResourceAmount(input)).toBe(expected);
  });

  it('uses a no-break space by default', () => {
    expect(THOUSANDS_SEPARATOR).toBe(' ');
  });

  it('accepts a custom separator', () => {
    expect(formatResourceAmount(1250, ' ')).toBe('1 250');
  });

  it('truncates fractions toward zero', () => {
    expect(formatResourceAmount(1250.99)).toBe(`1${nb}250`);
    expect(formatResourceAmount(-1250.99)).toBe(`-1${nb}250`);
  });

  it('handles negatives, -0, non-finite and huge values', () => {
    expect(formatResourceAmount(-5000)).toBe(`-5${nb}000`);
    expect(formatResourceAmount(-0)).toBe('0');
    expect(formatResourceAmount(Number.NaN)).toBe('0');
    expect(formatResourceAmount(Number.POSITIVE_INFINITY)).toBe('0');
    expect(formatResourceAmount(1e30)).toBe(formatResourceAmount(Number.MAX_SAFE_INTEGER));
  });
});

describe('ResourceBadge', () => {
  it.each<ResourceKind>(['brass', 'crystal', 'parchment', 'fire'])(
    'tile names the %s resource and amount in one accessible element',
    async (resource) => {
      await renderBadge(<ResourceBadge testID="res" resource={resource} amount={1250} />);
      const badge = screen.getByTestId('res');
      expect(badge).toHaveProp('accessible', true);
      expect(badge).toHaveAccessibleName(`${RESOURCE_NAMES_PL[resource]}: 1${nb}250`);
      expect(screen.getByTestId('res-glyph', hidden)).toHaveStyle({ width: 30, height: 30 });
      expect(screen.getByText(`1${nb}250`, hidden)).toBeOnTheScreen();
    },
  );

  it('card shows eyebrow, amount and name without a glyph (Figma 4:23028)', async () => {
    await renderBadge(<ResourceBadge testID="res" variant="card" resource="brass" amount={1250} />);
    expect(screen.getByText('Zasób', hidden)).toBeOnTheScreen();
    expect(screen.getByText(`1${nb}250`, hidden)).toBeOnTheScreen();
    expect(screen.getByText('Mosiądz', hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId('res-glyph', hidden)).not.toBeOnTheScreen();
  });

  it('uses the custom name in the accessible name and supports overrides', async () => {
    const { rerender } = await renderBadge(<ResourceBadge testID="res" resource="brass" amount={5} name="Brass" />);
    expect(screen.getByTestId('res')).toHaveAccessibleName('Brass: 5');

    await rerender(<ResourceBadge testID="res" resource="brass" amount={5} accessibilityLabel="5 sztuk mosiądzu" />);
    expect(screen.getByTestId('res')).toHaveAccessibleName('5 sztuk mosiądzu');
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('ResourceBadge tokens (%s theme)', (_scheme, theme: Theme) => {
  it('resolves semantic tokens', () => {
    expect(resolveResourceBadgeColors(theme)).toEqual({
      background: theme.colors.surface.default,
      border: theme.colors.border.subtle,
      eyebrow: theme.colors.action.accent,
      amount: theme.colors.text.primary,
      name: theme.colors.text.secondary,
      tileShadow: theme.elevation[8],
    });
  });

  it('applies Figma typography and metrics', () => {
    const styles = createResourceBadgeStyles(theme);
    expect(styles.shell).toMatchObject({ borderRadius: theme.components.card.radius });
    expect(styles.tile).toMatchObject({ padding: theme.spacing[8], minHeight: 83 });
    expect(styles.amount).toMatchObject(theme.typography.titleMedium);
    expect(styles.eyebrow).toMatchObject(theme.typography.labelSmall);
    expect(styles.name).toMatchObject(theme.typography.bodySmall);
  });
});
