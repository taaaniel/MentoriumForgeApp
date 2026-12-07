import type { ReactElement, ReactNode } from 'react';
import { Platform } from 'react-native';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { Chip, CHIP_SELECTED_MARKER } from './Chip';
import { createChipStyles, resolveChipAppearance } from './Chip.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('Chip', () => {
  it('is a button named by its label', async () => {
    await renderUi(<Chip label="Gramatyka" />);
    expect(screen.getByRole('button', { name: 'Gramatyka' })).toBeOnTheScreen();
  });

  it('calls onPress once per press', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(<Chip label="Gramatyka" onPress={onPress} />);
    await user.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes the selected state', async () => {
    const { rerender } = await renderUi(<Chip label="Gramatyka" />);
    expect(screen.getByRole('button')).not.toBeSelected();
    await rerender(<Chip label="Gramatyka" selected />);
    expect(screen.getByRole('button')).toBeSelected();
  });

  it('shows the ✓ marker only when selected, hidden from assistive tech', async () => {
    const { rerender } = await renderUi(<Chip label="Gramatyka" testID="c" />);
    expect(screen.queryByText(CHIP_SELECTED_MARKER, { includeHiddenElements: true })).not.toBeOnTheScreen();
    await rerender(<Chip label="Gramatyka" testID="c" selected />);
    expect(screen.queryByText(CHIP_SELECTED_MARKER)).not.toBeOnTheScreen();
    expect(screen.getByText(CHIP_SELECTED_MARKER, { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('expands the hit area to 48 dp while the visual chip keeps Figma padding', async () => {
    await renderUi(<Chip label="Gramatyka" testID="c" />);
    expect(screen.getByRole('button')).toHaveStyle({ minHeight: 48, minWidth: 48 });
    expect(screen.getByTestId('c-chip')).toHaveStyle({ paddingVertical: 8, paddingHorizontal: 12 });
  });

  it('switches fill between surface/default and surface/soft', async () => {
    const { rerender } = await renderUi(<Chip label="Gramatyka" testID="c" />);
    expect(screen.getByTestId('c-chip')).toHaveStyle({ backgroundColor: lightTheme.colors.surface.default });
    await rerender(<Chip label="Gramatyka" testID="c" selected />);
    expect(screen.getByTestId('c-chip')).toHaveStyle({ backgroundColor: lightTheme.colors.surface.soft });
  });

  it('shows the focus ring on focus', async () => {
    const { focusRingColor, focusRingWidth } = lightTheme.components.button;
    await renderUi(<Chip label="Gramatyka" testID="c" />);
    await fireEvent(screen.getByRole('button'), 'focus');
    expect(screen.getByTestId('c-chip')).toHaveStyle({ outlineColor: focusRingColor, outlineWidth: focusRingWidth });
    await fireEvent(screen.getByRole('button'), 'blur');
    expect(screen.getByTestId('c-chip')).not.toHaveStyle({ outlineColor: focusRingColor });
  });

  it('does not truncate long labels', async () => {
    const long = 'Słownictwo specjalistyczne z zakresu inżynierii mechanicznej i parowej';
    await renderUi(<Chip label={long} />);
    expect(screen.getByText(long)).not.toHaveProp('numberOfLines');
  });

  it('passes aria-pressed only on web', async () => {
    const { rerender } = await renderUi(<Chip label="Gramatyka" selected />);
    expect(screen.getByRole('button')).not.toHaveProp('aria-pressed');
    jest.replaceProperty(Platform, 'OS', 'web');
    await rerender(<Chip label="Gramatyka" selected />);
    expect(screen.getByRole('button')).toHaveProp('aria-pressed', true);
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('Chip tokens (%s theme)', (_scheme, theme: Theme) => {
  const c = theme.colors;

  it('resolves default and selected to theme tokens', () => {
    expect(resolveChipAppearance({ selected: false, focused: false }, theme)).toEqual({
      key: 'default',
      background: c.surface.default,
      borderColor: c.border.subtle,
      label: c.text.primary,
      marker: c.action.accent,
      focusRing: false,
    });
    expect(resolveChipAppearance({ selected: true, focused: true }, theme)).toMatchObject({
      key: 'selected',
      background: c.surface.soft,
      focusRing: true,
    });
  });

  it('uses Figma typography and touch target tokens', () => {
    const styles = createChipStyles(theme);
    expect(styles.target).toMatchObject({ minHeight: theme.sizes.touchTarget });
    expect(styles.label).toMatchObject({ ...theme.typography.labelSmall, color: c.text.primary });
    expect(styles.marker).toMatchObject({ ...theme.typography.labelMedium, color: c.action.accent });
  });
});
