import type { ReactElement, ReactNode } from 'react';
import { Platform } from 'react-native';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { Button, BUTTON_OFFLINE_HINT } from './Button';
import { ACTIVITY_INDICATOR_SMALL_SIZE, createButtonStyles, resolveButtonAppearance } from './Button.styles';
import type { ButtonAppearanceInput, ButtonKind } from './Button.types';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderButton = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('Button', () => {
  it('renders the label as an accessible button', async () => {
    await renderButton(<Button label="Kontynuuj" />);
    expect(screen.getByRole('button', { name: 'Kontynuuj' })).toBeOnTheScreen();
    expect(screen.getByText('Kontynuuj')).toBeOnTheScreen();
  });

  it('calls onPress exactly once per press', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderButton(<Button label="Kontynuuj" onPress={onPress} />);
    await user.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['disabled', { disabled: true }],
    ['loading', { loading: true }],
    ['offline', { offline: true }],
  ] as const)('does not call onPress when %s', async (_name, props) => {
    const onPress = jest.fn();
    const onClick = jest.fn();
    const user = userEvent.setup();
    await renderButton(<Button label="Kontynuuj" onPress={onPress} onClick={onClick} {...props} />);
    await user.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('exposes disabled and busy accessibility state', async () => {
    const { rerender } = await renderButton(<Button label="Kontynuuj" disabled />);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button')).not.toBeBusy();

    await rerender(<Button label="Kontynuuj" loading />);
    expect(screen.getByRole('button')).toBeBusy();
    expect(screen.getByRole('button')).toBeEnabled();

    await rerender(<Button label="Kontynuuj" offline />);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  // Button also passes aria-busy/aria-disabled for react-native-web (which ignores
  // accessibilityState). Native RN folds ARIA props into accessibilityState on the
  // host view, so here we assert the merged result stays consistent; the DOM
  // attributes are verified in the browser Storybook.
  it('keeps ARIA and accessibilityState in agreement', async () => {
    const { rerender } = await renderButton(<Button label="Kontynuuj" loading />);
    expect(screen.getByRole('button')).toHaveProp('accessibilityState', expect.objectContaining({ busy: true, disabled: false }));

    await rerender(<Button label="Kontynuuj" disabled />);
    expect(screen.getByRole('button')).toHaveProp('accessibilityState', expect.objectContaining({ busy: false, disabled: true }));
  });

  it('applies 16 px padding on all sides for size=large (Figma 4:22842)', async () => {
    await renderButton(<Button label="Kontynuuj" size="large" />);
    const { paddingLarge } = lightTheme.components.button;
    expect(screen.getByRole('button')).toHaveStyle({
      paddingVertical: paddingLarge,
      paddingHorizontal: paddingLarge,
    });
  });

  it('keeps medium padding for size=medium and small', async () => {
    const t = lightTheme.components.button;
    const { rerender } = await renderButton(<Button label="Kontynuuj" size="medium" />);
    expect(screen.getByRole('button')).toHaveStyle({
      paddingVertical: t.paddingVertical,
      paddingHorizontal: t.paddingHorizontal,
    });
    await rerender(<Button label="Kontynuuj" size="small" />);
    expect(screen.getByRole('button')).toHaveStyle({ paddingVertical: t.paddingVertical });
  });

  it('scales the loading spinner into the icon slot', async () => {
    await renderButton(<Button label="Kontynuuj" testID="cta" loading />);
    const { iconSize } = lightTheme.components.button;
    expect(screen.getByTestId('cta-spinner', { includeHiddenElements: true })).toHaveStyle({
      transform: [{ scale: iconSize / ACTIVITY_INDICATOR_SMALL_SIZE }],
    });
  });

  it('shows the focus ring on focus and keeps it while pressed', async () => {
    const { focusRingColor, focusRingWidth } = lightTheme.components.button;
    const ring = { outlineColor: focusRingColor, outlineWidth: focusRingWidth };
    await renderButton(<Button label="Kontynuuj" />);
    const button = screen.getByRole('button');
    expect(button).not.toHaveStyle(ring);

    await fireEvent(button, 'focus');
    expect(button).toHaveStyle(ring);

    await fireEvent(button, 'pressIn');
    expect(button).toHaveStyle(ring);

    await fireEvent(button, 'blur');
    expect(button).not.toHaveStyle(ring);
  });

  it('keeps the accessible name and visible label stable while loading', async () => {
    const { rerender } = await renderButton(<Button label="Kontynuuj" testID="cta" />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Kontynuuj');

    await rerender(<Button label="Kontynuuj" testID="cta" loading />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Kontynuuj');
    expect(screen.getByText('Kontynuuj')).toBeOnTheScreen();
    expect(screen.getByTestId('cta-spinner', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByTestId('cta-arrow')).not.toBeOnTheScreen();
  });

  it('prefers an explicit accessibilityLabel', async () => {
    await renderButton(<Button label="Dalej" accessibilityLabel="Przejdź do lekcji 2" />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Przejdź do lekcji 2');
  });

  it('shows the arrow by default and hides it when showArrow=false', async () => {
    const { rerender } = await renderButton(<Button label="Kontynuuj" testID="cta" />);
    expect(screen.getByTestId('cta-arrow')).toBeOnTheScreen();

    await rerender(<Button label="Kontynuuj" testID="cta" showArrow={false} />);
    expect(screen.queryByTestId('cta-arrow')).not.toBeOnTheScreen();
  });

  it('hides the arrow by default on non-primary kinds unless requested', async () => {
    const { rerender } = await renderButton(<Button label="Wstecz" kind="ghost" testID="b" />);
    expect(screen.queryByTestId('b-arrow')).not.toBeOnTheScreen();

    await rerender(<Button label="Dalej" kind="outline" testID="b" showArrow />);
    expect(screen.getByTestId('b-arrow')).toBeOnTheScreen();
  });

  it('adds an overridable offline hint', async () => {
    const { rerender } = await renderButton(<Button label="Kontynuuj" offline />);
    expect(screen.getByRole('button')).toHaveProp('accessibilityHint', BUTTON_OFFLINE_HINT);

    await rerender(<Button label="Kontynuuj" offline accessibilityHint="Połącz się z internetem" />);
    expect(screen.getByRole('button')).toHaveProp('accessibilityHint', 'Połącz się z internetem');
  });

  it('does not render the web-only description on native', async () => {
    await renderButton(<Button label="Kontynuuj" offline />);
    expect(screen.queryByText(BUTTON_OFFLINE_HINT, { includeHiddenElements: true })).not.toBeOnTheScreen();
    expect(screen.getByRole('button')).not.toHaveProp('aria-describedby');
  });

  describe('on web', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });

    it('exposes the offline hint via aria-describedby without changing the accessible name', async () => {
      await renderButton(<Button label="Kontynuuj" offline />);
      const button = screen.getByRole('button');
      const description = screen.getByText(BUTTON_OFFLINE_HINT, { includeHiddenElements: true });
      expect(description.props.nativeID).toEqual(expect.stringMatching(/^mf-button-hint-[a-zA-Z0-9_-]+$/));
      expect(button).toHaveProp('aria-describedby', description.props.nativeID);
      expect(button).toHaveAccessibleName('Kontynuuj');
    });

    it('omits the description when there is no hint', async () => {
      await renderButton(<Button label="Kontynuuj" />);
      expect(screen.getByRole('button')).not.toHaveProp('aria-describedby');
    });
  });

  it('does not truncate long labels', async () => {
    const long = 'Kontynuuj naukę i przejdź do następnego rozdziału tej długiej lekcji';
    await renderButton(<Button label={long} />);
    expect(screen.getByText(long)).not.toHaveProp('numberOfLines');
  });
});

const base: ButtonAppearanceInput = {
  kind: 'primary',
  status: 'default',
  disabled: false,
  offline: false,
  loading: false,
  interaction: 'none',
  focusVisible: false,
};

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveButtonAppearance (%s theme)', (_scheme, theme: Theme) => {
  const kinds = theme.components.button.kinds;

  it.each<ButtonKind>(['primary', 'secondary', 'outline', 'ghost', 'destructive'])(
    'returns the %s token set',
    (kind) => {
      const result = resolveButtonAppearance({ ...base, kind }, theme);
      expect(result.key).toBe(kind);
      expect(result.tokens).toBe(kinds[kind]);
      expect(result.focusRing).toBe(false);
    },
  );

  it('maps primary hover and pressed to their own tokens', () => {
    expect(resolveButtonAppearance({ ...base, interaction: 'hover' }, theme).tokens).toBe(kinds.primaryHover);
    expect(resolveButtonAppearance({ ...base, interaction: 'pressed' }, theme).tokens).toBe(
      kinds.primaryPressed,
    );
  });

  it('keeps resting tokens for non-primary hover/pressed (no Figma variant)', () => {
    expect(resolveButtonAppearance({ ...base, kind: 'outline', interaction: 'pressed' }, theme).tokens).toBe(
      kinds.outline,
    );
  });

  it('keeps primary tokens while loading', () => {
    expect(resolveButtonAppearance({ ...base, loading: true, interaction: 'pressed' }, theme).tokens).toBe(
      kinds.primary,
    );
  });

  it('uses disabled tokens for disabled and offline, ignoring status and kind', () => {
    expect(resolveButtonAppearance({ ...base, disabled: true }, theme).tokens).toBe(kinds.disabled);
    expect(
      resolveButtonAppearance({ ...base, kind: 'destructive', offline: true, status: 'success' }, theme).tokens,
    ).toBe(kinds.disabled);
  });

  it('uses success tokens for success status', () => {
    expect(resolveButtonAppearance({ ...base, kind: 'outline', status: 'success' }, theme).tokens).toBe(
      kinds.success,
    );
  });

  it('keeps the focus ring with hover/pressed tokens while keyboard-focused', () => {
    const pressed = resolveButtonAppearance({ ...base, interaction: 'pressed', focusVisible: true }, theme);
    expect(pressed.tokens).toBe(kinds.primaryPressed);
    expect(pressed.focusRing).toBe(true);
    expect(resolveButtonAppearance({ ...base, kind: 'ghost', focusVisible: true }, theme).focusRing).toBe(true);
    expect(resolveButtonAppearance({ ...base, focusVisible: true, offline: true }, theme).focusRing).toBe(false);
  });

  it('draws the focus ring only for enabled focused buttons', () => {
    expect(resolveButtonAppearance({ ...base, interaction: 'focused' }, theme).focusRing).toBe(true);
    expect(resolveButtonAppearance({ ...base, interaction: 'focused', disabled: true }, theme).focusRing).toBe(
      false,
    );
  });
});

/** Collect every string reachable from a token object (colours, gradient stops, shadows). */
function collectStrings(value: unknown, into: Set<string> = new Set()): Set<string> {
  if (typeof value === 'string') into.add(value);
  else if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) collectStrings(child, into);
  }
  return into;
}

/** Collect [key, value] pairs for colour-bearing style properties. */
function collectColourStyles(value: unknown, into: [string, string][] = []): [string, string][] {
  if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (typeof child === 'string' && /color$/i.test(key)) into.push([key, child]);
      else if (key === 'boxShadow' && typeof child === 'string') into.push([key, child]);
      else collectColourStyles(child, into);
    }
  }
  return into;
}

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('createButtonStyles (%s theme)', (_scheme, theme: Theme) => {
  it('only uses colours and shadows defined by theme tokens', () => {
    const allowed = collectStrings({ colors: theme.colors, button: theme.components.button });
    const used = collectColourStyles(createButtonStyles(theme));
    expect(used.length).toBeGreaterThan(0);
    for (const [key, value] of used) {
      expect({ key, value, fromTheme: allowed.has(value) }).toEqual({ key, value, fromTheme: true });
    }
  });

  it('applies Figma metrics from component tokens', () => {
    const styles = createButtonStyles(theme);
    const t = theme.components.button;
    expect(styles.container).toMatchObject({
      minHeight: t.minHeight,
      borderRadius: t.radius,
      gap: t.gap,
      paddingHorizontal: t.paddingHorizontal,
      paddingVertical: t.paddingVertical,
    });
    expect(styles.containerLarge).toEqual({ paddingHorizontal: t.paddingLarge, paddingVertical: t.paddingLarge });
    expect(styles.focusRing).toMatchObject({ outlineColor: t.focusRingColor, outlineWidth: t.focusRingWidth });
    expect(styles.label).toMatchObject(theme.typography.labelMedium);
    expect(styles.labelLarge).toMatchObject(theme.typography.labelLarge);
  });
});

describe('Button loading spinner a11y (BTN-QA-09)', () => {
  it('hides the spinner wrapper from assistive tech, including on web', async () => {
    await renderButton(<Button label="Zapisz" loading testID="cta" />);
    const spinner = screen.getByTestId('cta-spinner', { includeHiddenElements: true });
    expect(spinner.parent).toHaveProp('aria-hidden', true);
  });
});
