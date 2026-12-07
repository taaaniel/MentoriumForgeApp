import type { ReactElement, ReactNode } from 'react';
import { render, screen } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { ProgressBar } from './ProgressBar';
import { createProgressBarStyles, resolveProgressBarAppearance } from './ProgressBar.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('ProgressBar', () => {
  it('is a named progressbar with bounds and current value', async () => {
    await renderUi(<ProgressBar value={69} accessibilityLabel="Postęp lekcji" />);
    const bar = screen.getByRole('progressbar', { name: 'Postęp lekcji' });
    expect(bar).toHaveAccessibilityValue({ min: 0, max: 100, now: 69 });
  });

  it('keeps aria-value* in agreement with accessibilityValue', async () => {
    await renderUi(<ProgressBar value={3} max={5} accessibilityLabel="Postęp" accessibilityValueText="3 z 5 lekcji" />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAccessibilityValue({ min: 0, max: 5, now: 3, text: '3 z 5 lekcji' });
    expect(bar).toHaveProp('aria-valuenow', 3);
    expect(bar).toHaveProp('aria-valuemax', 5);
    expect(bar).toHaveProp('aria-valuemin', 0);
  });

  it('clamps out-of-range values', async () => {
    const { rerender } = await renderUi(<ProgressBar value={140} accessibilityLabel="Postęp" testID="p" />);
    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 100 });
    expect(screen.getByTestId('p-fill')).toHaveStyle({ width: '100%' });
    await rerender(<ProgressBar value={-5} accessibilityLabel="Postęp" testID="p" />);
    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: 0 });
    expect(screen.getByTestId('p-fill')).toHaveStyle({ width: '0%' });
  });

  it('uses accent fill in progress and success fill when complete', async () => {
    const { rerender } = await renderUi(<ProgressBar value={50} accessibilityLabel="Postęp" testID="p" />);
    expect(screen.getByTestId('p-fill')).toHaveStyle({
      width: '50%',
      backgroundColor: lightTheme.colors.action.accent,
    });
    await rerender(<ProgressBar value={100} accessibilityLabel="Postęp" testID="p" />);
    expect(screen.getByTestId('p-fill')).toHaveStyle({ backgroundColor: lightTheme.colors.status.success });
  });

  it('is not interactive', async () => {
    await renderUi(<ProgressBar value={50} accessibilityLabel="Postęp" />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('ProgressBar tokens (%s theme)', (_scheme, theme: Theme) => {
  const c = theme.colors;

  it('resolves default and complete to theme tokens', () => {
    expect(resolveProgressBarAppearance({ value: 25, min: 0, max: 100 }, theme)).toEqual({
      key: 'default',
      now: 25,
      ratio: 0.25,
      fillColor: c.action.accent,
      trackColor: c.surface.soft,
    });
    expect(resolveProgressBarAppearance({ value: 5, min: 0, max: 5 }, theme)).toMatchObject({
      key: 'complete',
      ratio: 1,
      fillColor: c.status.success,
    });
  });

  it('handles a degenerate range without dividing by zero', () => {
    expect(resolveProgressBarAppearance({ value: 0, min: 0, max: 0 }, theme).ratio).toBe(1);
    expect(resolveProgressBarAppearance({ value: -1, min: 0, max: 0 }, theme).ratio).toBe(1);
  });

  it('uses Figma container and track tokens', () => {
    const styles = createProgressBarStyles(theme);
    expect(styles.container).toMatchObject({
      backgroundColor: c.surface.default,
      borderColor: c.border.subtle,
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
    });
    expect(styles.track).toMatchObject({
      backgroundColor: c.surface.soft,
      height: theme.spacing[8],
      borderRadius: theme.radius[4],
    });
    expect(styles.fillDefault.backgroundColor).toBe(c.action.accent);
    expect(styles.fillComplete.backgroundColor).toBe(c.status.success);
  });
});
