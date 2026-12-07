import type { ReactElement, ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import {
  buildStatisticAccessibilityLabel,
  StatisticCard,
  STATISTIC_EMPTY_VALUE,
} from './StatisticCard';
import { createStatisticCardStyles, resolveStatisticCardColors } from './StatisticCard.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderCard = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });
const hidden = { includeHiddenElements: true } as const;

describe('StatisticCard', () => {
  it('renders label, value and caption', async () => {
    await renderCard(<StatisticCard label="Seria" value="12 dni" caption="Z rzędu" />);
    expect(screen.getByText('Seria', hidden)).toBeOnTheScreen();
    expect(screen.getByText('12 dni', hidden)).toBeOnTheScreen();
    expect(screen.getByText('Z rzędu', hidden)).toBeOnTheScreen();
  });

  it('is one accessible summary: name, value, caption in that order', async () => {
    await renderCard(<StatisticCard testID="stat" label="Seria" value="12 dni" caption="Z rzędu" />);
    const card = screen.getByTestId('stat');
    expect(card).toHaveProp('accessible', true);
    expect(card).toHaveAccessibleName('Seria, 12 dni, Z rzędu');
    expect(card).not.toHaveProp('onPress');
  });

  it('shows an em dash and speaks "brak danych" when there is no value', async () => {
    await renderCard(<StatisticCard testID="stat" label="Seria" />);
    expect(screen.getByText(STATISTIC_EMPTY_VALUE, hidden)).toBeOnTheScreen();
    expect(screen.getByTestId('stat')).toHaveAccessibleName('Seria, brak danych');
  });

  it('prefers an explicit accessibilityLabel', async () => {
    await renderCard(<StatisticCard testID="stat" label="Seria" value="12" accessibilityLabel="Seria 12 dni" />);
    expect(screen.getByTestId('stat')).toHaveAccessibleName('Seria 12 dni');
  });

  it('renders the tile pictogram only in the tile variant and hides the caption', async () => {
    const { rerender } = await renderCard(
      <StatisticCard testID="stat" variant="tile" icon="streak" label="Seria" value="12 dni" caption="Z rzędu" />,
    );
    expect(screen.getByTestId('stat-icon', hidden)).toHaveStyle({ width: 27, height: 27 });
    expect(screen.queryByText('Z rzędu', hidden)).not.toBeOnTheScreen();
    // Caption stays in the accessible summary.
    expect(screen.getByTestId('stat')).toHaveAccessibleName('Seria, 12 dni, Z rzędu');

    await rerender(<StatisticCard testID="stat" icon="streak" label="Seria" value="12 dni" />);
    expect(screen.queryByTestId('stat-icon', hidden)).not.toBeOnTheScreen();
  });

  it('does not truncate long text', async () => {
    const long = 'Łączny czas nauki w tym semestrze';
    await renderCard(<StatisticCard label={long} value="1 250 godzin" />);
    expect(screen.getByText(long, hidden)).not.toHaveProp('numberOfLines');
  });
});

describe('buildStatisticAccessibilityLabel', () => {
  it('skips missing parts', () => {
    expect(buildStatisticAccessibilityLabel('Postęp', '77%', undefined)).toBe('Postęp, 77%');
    expect(buildStatisticAccessibilityLabel('Postęp', undefined, '', 'no data')).toBe('Postęp, no data');
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('StatisticCard tokens (%s theme)', (_scheme, theme: Theme) => {
  it('resolves semantic tokens', () => {
    expect(resolveStatisticCardColors(theme)).toEqual({
      background: theme.components.card.fill,
      border: theme.colors.border.subtle,
      eyebrow: theme.colors.action.accent,
      tileLabel: theme.colors.text.primary,
      value: theme.colors.text.primary,
      caption: theme.colors.text.secondary,
      shadow: theme.elevation[8],
    });
  });

  it('applies Figma typography and card metrics', () => {
    const styles = createStatisticCardStyles(theme);
    expect(styles.shell).toMatchObject({ borderRadius: theme.components.card.radius });
    expect(styles.card).toMatchObject({ paddingHorizontal: theme.components.card.padding });
    expect(styles.eyebrow).toMatchObject(theme.typography.labelSmall);
    expect(styles.value).toMatchObject(theme.typography.h3);
    expect(styles.caption).toMatchObject(theme.typography.bodySmall);
    expect(styles.tileLabel).toMatchObject(theme.typography.caption);
  });
});
