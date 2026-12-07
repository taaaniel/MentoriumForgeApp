import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { render, screen, waitFor } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { Skeleton, SKELETON_DEFAULT_LABEL } from './Skeleton';
import { createSkeletonStyles, resolveSkeletonAppearance, SKELETON_GLYPH } from './Skeleton.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('Skeleton', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is announced as a busy progressbar named "Ładowanie" by default', async () => {
    await renderUi(<Skeleton animated={false} />);
    const region = screen.getByRole('progressbar', { name: SKELETON_DEFAULT_LABEL });
    expect(region).toBeBusy();
    expect(SKELETON_DEFAULT_LABEL).toBe('Ładowanie');
    expect(screen.getByText(SKELETON_GLYPH)).toBeOnTheScreen();
  });

  it('uses the label as accessible name unless overridden', async () => {
    const { rerender } = await renderUi(<Skeleton label="Loading" animated={false} />);
    expect(screen.getByRole('progressbar', { name: 'Loading' })).toBeOnTheScreen();
    await rerender(<Skeleton label="Loading" accessibilityLabel="Ładowanie lekcji" animated={false} />);
    expect(screen.getByRole('progressbar', { name: 'Ładowanie lekcji' })).toBeOnTheScreen();
  });

  it('can be hidden from the accessibility tree', async () => {
    await renderUi(<Skeleton animated={false} hideFromAccessibility testID="sk" />);
    expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('sk')).not.toBeOnTheScreen();
    expect(screen.getByTestId('sk', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('does not query reduce motion or animate when animated=false', async () => {
    const query = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
    const loop = jest.spyOn(Animated, 'loop');
    await renderUi(<Skeleton animated={false} />);
    expect(query).not.toHaveBeenCalled();
    expect(loop).not.toHaveBeenCalled();
  });

  it('does not animate when reduce motion is enabled', async () => {
    const query = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const loop = jest.spyOn(Animated, 'loop');
    await renderUi(<Skeleton />);
    await waitFor(() => expect(query).toHaveBeenCalled());
    expect(loop).not.toHaveBeenCalled();
  });

  it('starts the pulse when reduce motion is off', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const start = jest.fn();
    const stop = jest.fn();
    const loop = jest
      .spyOn(Animated, 'loop')
      .mockReturnValue({ start, stop, reset: jest.fn() });
    const { unmount } = await renderUi(<Skeleton />);
    await waitFor(() => expect(loop).toHaveBeenCalledTimes(1));
    expect(start).toHaveBeenCalledTimes(1);
    await unmount();
    expect(stop).toHaveBeenCalled();
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveSkeletonAppearance (%s theme)', (_scheme, theme: Theme) => {
  it('returns Figma tokens from the theme', () => {
    const c = theme.colors;
    expect(resolveSkeletonAppearance(theme)).toEqual({
      background: c.surface.soft,
      border: c.border.subtle,
      indicator: c.action.accent,
      label: c.text.primary,
      pulseMinOpacity: theme.opacity.disabled,
    });
  });

  it('builds styles from theme tokens', () => {
    const styles = createSkeletonStyles(theme);
    expect(styles.container).toMatchObject({
      backgroundColor: theme.colors.surface.soft,
      borderColor: theme.colors.border.subtle,
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
      gap: theme.spacing[8],
    });
    expect(styles.indicator).toMatchObject({ ...theme.typography.labelMedium, color: theme.colors.action.accent });
    expect(styles.label).toMatchObject({ ...theme.typography.labelSmall, color: theme.colors.text.primary });
  });
});
