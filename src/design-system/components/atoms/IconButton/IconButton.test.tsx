import type { ReactElement, ReactNode } from 'react';
import { Platform } from 'react-native';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { IconButton } from './IconButton';
import {
  createIconButtonStyles,
  createIconButtonTokens,
  ICON_BUTTON_GLYPH_SIZE,
  resolveIconButtonAppearance,
} from './IconButton.styles';
import type { IconButtonAppearanceInput } from './IconButton.types';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('IconButton', () => {
  it('exposes the required accessibilityLabel as the button name', async () => {
    await renderUi(<IconButton icon="plus" accessibilityLabel="Dodaj" />);
    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeOnTheScreen();
  });

  it('calls onPress once per press', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(<IconButton icon="plus" accessibilityLabel="Dodaj" onPress={onPress} />);
    await user.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('blocks presses and exposes disabled state when disabled', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(<IconButton icon="plus" accessibilityLabel="Dodaj" onPress={onPress} disabled />);
    const button = screen.getByRole('button');
    await user.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
    expect(button).toHaveProp('accessibilityState', expect.objectContaining({ disabled: true }));
  });

  it('keeps a 48 dp target and grows to 68 dp for size=large', async () => {
    const { rerender } = await renderUi(<IconButton icon="plus" accessibilityLabel="Dodaj" />);
    expect(screen.getByRole('button')).toHaveStyle({ width: 48, height: 48 });
    await rerender(<IconButton icon="mic" accessibilityLabel="Mów" kind="primary" size="large" />);
    expect(screen.getByRole('button')).toHaveStyle({ width: 68, height: 68 });
  });

  it('renders the glyph at the Figma frame size', async () => {
    const { rerender } = await renderUi(<IconButton icon="plus" accessibilityLabel="Dodaj" testID="ib" />);
    expect(screen.getByTestId('ib-glyph', { includeHiddenElements: true })).toHaveProp(
      'width',
      ICON_BUTTON_GLYPH_SIZE.medium,
    );
    await rerender(<IconButton icon="mic" accessibilityLabel="Mów" size="large" testID="ib" />);
    expect(screen.getByTestId('ib-glyph', { includeHiddenElements: true })).toHaveProp(
      'width',
      ICON_BUTTON_GLYPH_SIZE.large,
    );
  });

  it('switches the border to feedback.focus on focus (default kind, Figma 4:22953)', async () => {
    await renderUi(<IconButton icon="plus" accessibilityLabel="Dodaj" />);
    const button = screen.getByRole('button');
    expect(button).toHaveStyle({ borderColor: lightTheme.colors.border.subtle });
    await fireEvent(button, 'focus');
    expect(button).toHaveStyle({ borderColor: lightTheme.colors.feedback.focus });
    await fireEvent(button, 'blur');
    expect(button).toHaveStyle({ borderColor: lightTheme.colors.border.subtle });
  });

  it('draws the Button focus ring on primary/outline kinds', async () => {
    const { focusRingColor, focusRingWidth } = lightTheme.components.button;
    await renderUi(<IconButton icon="x" accessibilityLabel="Zamknij" kind="outline" tone="error" />);
    const button = screen.getByRole('button');
    await fireEvent(button, 'focus');
    expect(button).toHaveStyle({ outlineColor: focusRingColor, outlineWidth: focusRingWidth });
  });

  it('does not throw on web when the host node has no DOM attributes', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await renderUi(<IconButton icon="plus" accessibilityLabel="Dodaj" tooltip="Dodaj fiszkę" />);
    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeOnTheScreen();
  });
});

const base: IconButtonAppearanceInput = {
  kind: 'default',
  tone: 'accent',
  disabled: false,
  interaction: 'none',
  focusVisible: false,
};

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveIconButtonAppearance (%s theme)', (_scheme, theme: Theme) => {
  const c = theme.colors;

  it('maps default kind to surface/default, border/subtle and accent glyph (4:22951)', () => {
    const { key, tokens } = resolveIconButtonAppearance(base, theme);
    expect(key).toBe('default');
    expect(tokens).toMatchObject({
      background: c.surface.default,
      borderColor: c.border.subtle,
      glyph: c.action.accent,
    });
  });

  it('maps disabled to text/secondary glyph for every kind and hides focus (4:22955)', () => {
    for (const kind of ['default', 'primary', 'outline'] as const) {
      const r = resolveIconButtonAppearance({ ...base, kind, disabled: true, focusVisible: true }, theme);
      expect(r.key).toBe('disabled');
      expect(r.tokens.glyph).toBe(c.text.secondary);
      expect(r.focusBorder || r.focusRing).toBe(false);
    }
  });

  it('reuses the Button primary gradient and label colour for primary', () => {
    const { tokens } = resolveIconButtonAppearance({ ...base, kind: 'primary' }, theme);
    expect(tokens.background).toBe(theme.components.button.kinds.primary.background);
    expect(tokens.glyph).toBe(theme.components.button.kinds.primary.icon);
    expect(tokens.innerShadow).toBe(theme.components.button.kinds.primary.innerShadow);
  });

  it.each([
    ['accent', 'outlineAccent'],
    ['error', 'outlineError'],
    ['success', 'outlineSuccess'],
  ] as const)('maps outline tone %s to its status/action colour', (tone, key) => {
    const expected = { accent: c.action.accent, error: c.status.error, success: c.status.success }[tone];
    const r = resolveIconButtonAppearance({ ...base, kind: 'outline', tone }, theme);
    expect(r.key).toBe(key);
    expect(r.tokens).toMatchObject({ borderColor: expected, glyph: expected, background: c.surface.default });
  });

  it('uses focus border for default and focus ring for other kinds', () => {
    expect(resolveIconButtonAppearance({ ...base, interaction: 'focused' }, theme)).toMatchObject({
      focusBorder: true,
      focusRing: false,
    });
    expect(resolveIconButtonAppearance({ ...base, kind: 'primary', focusVisible: true }, theme)).toMatchObject({
      focusBorder: false,
      focusRing: true,
    });
  });
});

function collectStrings(value: unknown, into: Set<string> = new Set()): Set<string> {
  if (typeof value === 'string') into.add(value);
  else if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) collectStrings(child, into);
  }
  return into;
}

function collectColourStyles(value: unknown, into: [string, string][] = []): [string, string][] {
  if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (typeof child === 'string' && (/color$/i.test(key) || key === 'boxShadow')) into.push([key, child]);
      else collectColourStyles(child, into);
    }
  }
  return into;
}

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('createIconButtonStyles (%s theme)', (_scheme, theme: Theme) => {
  it('only uses colours and shadows from theme tokens', () => {
    const allowed = collectStrings({
      colors: theme.colors,
      button: theme.components.button,
      elevation: theme.elevation,
      tokens: createIconButtonTokens(theme),
      transparent: 'transparent',
    });
    const used = collectColourStyles(createIconButtonStyles(theme));
    expect(used.length).toBeGreaterThan(0);
    for (const [key, value] of used) {
      expect({ key, value, fromTheme: allowed.has(value) }).toEqual({ key, value, fromTheme: true });
    }
  });
});

describe('IconButton glyph layering (DS-QA-01)', () => {
  it('positions the glyph wrapper above the absolute gradient/highlight layers', async () => {
    const styles = createIconButtonStyles(lightTheme);
    expect(styles.glyph).toMatchObject({ position: 'relative', zIndex: 1 });
    await renderUi(<IconButton icon="plus" kind="primary" accessibilityLabel="Dodaj" testID="ib" />);
    const glyph = screen.getByTestId('ib-glyph', { includeHiddenElements: true });
    expect(glyph.parent).toHaveStyle({ position: 'relative', zIndex: 1 });
  });
});
