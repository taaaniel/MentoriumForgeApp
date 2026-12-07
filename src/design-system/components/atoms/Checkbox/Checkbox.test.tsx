import type { ReactElement, ReactNode } from 'react';
import { Platform } from 'react-native';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { RadioButton } from '../RadioButton';
import { Switch } from '../Switch';
import { Checkbox } from './Checkbox';
import {
  CHECKBOX_GLYPHS,
  createSelectionControlStyles,
  resolveSelectionControlAppearance,
  SELECTION_CONTROL_RADIUS,
} from './Checkbox.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('Checkbox', () => {
  it('renders an accessible checkbox named by its label', async () => {
    await renderUi(<Checkbox label="Zapamiętaj postęp" checked={false} />);
    const box = screen.getByRole('checkbox', { name: 'Zapamiętaj postęp' });
    expect(box).toBeOnTheScreen();
    expect(box).not.toBeChecked();
  });

  it('calls onChange with the toggled value', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    const { rerender } = await renderUi(<Checkbox label="Zapamiętaj" checked={false} onChange={onChange} />);
    await user.press(screen.getByRole('checkbox'));
    expect(onChange).toHaveBeenLastCalledWith(true);

    await rerender(<Checkbox label="Zapamiętaj" checked onChange={onChange} />);
    await user.press(screen.getByRole('checkbox'));
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('does not call onChange when disabled and exposes the disabled state', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderUi(<Checkbox label="Zapamiętaj" checked={false} disabled onChange={onChange} />);
    const box = screen.getByRole('checkbox');
    await user.press(box);
    expect(onChange).not.toHaveBeenCalled();
    expect(box).toBeDisabled();
  });

  it('exposes checked state and keeps ARIA in agreement', async () => {
    await renderUi(<Checkbox label="Zapamiętaj" checked />);
    const box = screen.getByRole('checkbox');
    expect(box).toBeChecked();
    expect(box).toHaveProp('accessibilityState', expect.objectContaining({ checked: true, disabled: false }));
  });

  it('renders the Figma glyph for each state, hidden from assistive technology', async () => {
    const { rerender } = await renderUi(<Checkbox label="A" checked={false} testID="cb" />);
    expect(screen.queryByTestId('cb-indicator')).not.toBeOnTheScreen();
    expect(screen.getByTestId('cb-indicator', { includeHiddenElements: true })).toHaveTextContent(
      CHECKBOX_GLYPHS.off,
    );
    await rerender(<Checkbox label="A" checked testID="cb" />);
    expect(screen.getByTestId('cb-indicator', { includeHiddenElements: true })).toHaveTextContent(
      CHECKBOX_GLYPHS.on,
    );
  });

  it('supports an accessible name without a visible label', async () => {
    await renderUi(<Checkbox accessibilityLabel="Zaznacz wszystko" checked={false} />);
    expect(screen.getByRole('checkbox', { name: 'Zaznacz wszystko' })).toBeOnTheScreen();
  });

  it('applies selected tokens and the keyboard focus ring', async () => {
    await renderUi(<Checkbox label="A" checked />);
    const box = screen.getByRole('checkbox');
    expect(box).toHaveStyle({ backgroundColor: lightTheme.colors.surface.soft });
    const ring = { outlineColor: lightTheme.colors.feedback.focus, outlineWidth: lightTheme.borderWidth.focusRing };
    expect(box).not.toHaveStyle(ring);
    await fireEvent(box, 'focus');
    expect(box).toHaveStyle(ring);
    await fireEvent(box, 'blur');
    expect(box).not.toHaveStyle(ring);
  });

  it('does not truncate long labels', async () => {
    const long = 'Przypominaj mi codziennie o powtórce fiszek z poprzedniego tygodnia, także w weekendy';
    await renderUi(<Checkbox label={long} checked={false} />);
    expect(screen.getByText(long)).not.toHaveProp('numberOfLines');
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveSelectionControlAppearance (%s theme)', (_scheme, theme: Theme) => {
  const c = theme.colors;
  const base = { selected: false, disabled: false, focusVisible: false };

  it('maps Default to surface.default + action.accent', () => {
    expect(resolveSelectionControlAppearance(base, theme)).toEqual({
      key: 'default',
      background: c.surface.default,
      border: c.border.subtle,
      indicator: c.action.accent,
      label: c.text.primary,
      focusRing: false,
    });
  });

  it('maps Selected to surface.soft', () => {
    const result = resolveSelectionControlAppearance({ ...base, selected: true }, theme);
    expect(result.key).toBe('selected');
    expect(result.background).toBe(c.surface.soft);
    expect(result.indicator).toBe(c.action.accent);
  });

  it('maps Disabled to text.secondary indicator and never draws the focus ring', () => {
    const result = resolveSelectionControlAppearance({ selected: true, disabled: true, focusVisible: true }, theme);
    expect(result.key).toBe('disabled');
    expect(result.background).toBe(c.surface.default);
    expect(result.indicator).toBe(c.text.secondary);
    expect(result.focusRing).toBe(false);
  });

  it('draws the focus ring for focused enabled controls', () => {
    expect(resolveSelectionControlAppearance({ ...base, focusVisible: true }, theme).focusRing).toBe(true);
  });

  it('builds styles from theme tokens and Figma metrics', () => {
    const styles = createSelectionControlStyles(theme);
    expect(styles.container).toMatchObject({
      minHeight: theme.sizes.touchTarget,
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
      gap: theme.spacing[8],
      borderRadius: SELECTION_CONTROL_RADIUS,
      borderWidth: theme.borderWidth.hairline,
    });
    expect(styles.indicator).toMatchObject(theme.typography.labelMedium);
    expect(styles.label).toMatchObject(theme.typography.labelSmall);
    expect(styles.appearances.selected.container.backgroundColor).toBe(c.surface.soft);
    expect(styles.appearances.disabled.indicator.color).toBe(c.text.secondary);
    expect(styles.focusRing.outlineColor).toBe(c.feedback.focus);
  });
});

describe('SelectionControl keyboard and target (DS-QA-04, DS-QA-05)', () => {
  const space = () => ({ nativeEvent: { key: ' ', repeat: false }, preventDefault: jest.fn() });

  describe('on web', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'web');
    });
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('toggles a checkbox with Space and prevents page scroll', async () => {
      const onChange = jest.fn();
      await renderUi(<Checkbox label="Zapamiętaj" checked={false} onChange={onChange} />);
      const event = space();
      await fireEvent(screen.getByRole('checkbox'), 'keyDown', event);
      expect(onChange).toHaveBeenCalledWith(true);
      expect(event.preventDefault).toHaveBeenCalled();
    });

    it('toggles a switch and selects a radio with Space', async () => {
      const onSwitch = jest.fn();
      const onRadio = jest.fn();
      await renderUi(
        <>
          <Switch label="Powiadomienia" value={false} onChange={onSwitch} />
          <RadioButton label="Angielski" selected={false} onChange={onRadio} />
        </>,
      );
      await fireEvent(screen.getByRole('switch'), 'keyDown', space());
      await fireEvent(screen.getByRole('radio'), 'keyDown', space());
      expect(onSwitch).toHaveBeenCalledWith(true);
      expect(onRadio).toHaveBeenCalledWith(true);
    });

    it('ignores Space when disabled, other keys and auto-repeat', async () => {
      const onChange = jest.fn();
      const { rerender } = await renderUi(<Checkbox label="Zapamiętaj" checked={false} onChange={onChange} disabled />);
      await fireEvent(screen.getByRole('checkbox'), 'keyDown', space());
      await rerender(<Checkbox label="Zapamiętaj" checked={false} onChange={onChange} />);
      await fireEvent(screen.getByRole('checkbox'), 'keyDown', { nativeEvent: { key: 'a' }, preventDefault: jest.fn() });
      await fireEvent(screen.getByRole('checkbox'), 'keyDown', {
        nativeEvent: { key: ' ', repeat: true },
        preventDefault: jest.fn(),
      });
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  it('does not attach the web key handler on native', async () => {
    await renderUi(<Checkbox label="Zapamiętaj" checked={false} />);
    expect(screen.getByRole('checkbox')).not.toHaveProp('onKeyDown');
  });

  it('keeps a 48 dp minimum width and centres the glyph without a label', async () => {
    await renderUi(<Switch value accessibilityLabel="Powiadomienia" />);
    expect(screen.getByRole('switch')).toHaveStyle({
      minWidth: lightTheme.sizes.touchTarget,
      minHeight: lightTheme.sizes.touchTarget,
      justifyContent: 'center',
    });
  });
});
