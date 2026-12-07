import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { Input } from './Input';
import { createInputStyles, INPUT_FIELD_RADIUS, resolveInputAppearance } from './Input.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('Input', () => {
  it('names the field by its persistent label and shows the value', async () => {
    await renderUi(<Input label="Nazwa agenta" value="English Coach" helperText="Maks. 40 znaków" />);
    const field = screen.getByLabelText('Nazwa agenta');
    expect(field).toHaveDisplayValue('English Coach');
    expect(screen.getByText('Nazwa agenta')).toBeOnTheScreen();
    expect(field).toHaveProp('accessibilityHint', 'Maks. 40 znaków');
  });

  it('calls onChangeText as the user types (controlled)', async () => {
    const onChangeText = jest.fn();
    const user = userEvent.setup();
    await renderUi(<Input label="Nazwa" value="" onChangeText={onChangeText} />);
    await user.type(screen.getByLabelText('Nazwa'), 'Ab');
    expect(onChangeText).toHaveBeenNthCalledWith(1, 'A');
    expect(onChangeText).toHaveBeenNthCalledWith(2, 'b');
  });

  it('is not editable and exposes disabled when disabled', async () => {
    await renderUi(<Input label="Nazwa" value="x" disabled />);
    const field = screen.getByLabelText('Nazwa');
    expect(field).toHaveProp('editable', false);
    expect(field).toBeDisabled();
    expect(field).toHaveStyle({ backgroundColor: lightTheme.colors.surface.soft });
  });

  it('is read-only but not announced as disabled in the read-only state', async () => {
    await renderUi(<Input label="Nazwa" value="x" readOnly />);
    const field = screen.getByLabelText('Nazwa');
    expect(field).toHaveProp('readOnly', true);
    expect(field).toHaveProp('editable', true);
    // RNTL's toBeDisabled() treats readOnly as disabled; assert the announced state instead.
    expect(field).toHaveProp('accessibilityState', expect.objectContaining({ disabled: false }));
  });

  it('exposes loading as busy', async () => {
    await renderUi(<Input label="Nazwa" value="x" loading />);
    expect(screen.getByLabelText('Nazwa')).toHaveProp(
      'accessibilityState',
      expect.objectContaining({ busy: true, disabled: false }),
    );
  });

  it('draws the 2 px focus border while focused and keeps the value from shifting', async () => {
    await renderUi(<Input label="Nazwa" value="x" />);
    const field = screen.getByLabelText('Nazwa');
    const t = lightTheme;
    expect(field).toHaveStyle({ borderColor: t.colors.border.subtle, borderWidth: 1, padding: 12 });
    await fireEvent(field, 'focus');
    expect(field).toHaveStyle({ borderColor: t.colors.feedback.focus, borderWidth: 2, padding: 11 });
    await fireEvent(field, 'blur');
    expect(field).toHaveStyle({ borderColor: t.colors.border.subtle, borderWidth: 1 });
  });

  it('shows the error message in status.error inside a polite live region', async () => {
    await renderUi(<Input label="Nazwa" value="" status="error" helperText="Nazwa jest wymagana." testID="in" />);
    const helper = screen.getByTestId('in-helper');
    expect(helper).toHaveTextContent('Nazwa jest wymagana.');
    expect(helper).toHaveStyle({ color: lightTheme.colors.status.error });
    expect(helper).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.getByLabelText('Nazwa')).toHaveStyle({ borderColor: lightTheme.colors.status.error });
  });

  it('announces an error that appears after validation (iOS), not on first render', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    const { rerender } = await renderUi(
      <Input label="Nazwa" value="" status="error" helperText="Pierwszy błąd" />,
    );
    expect(announce).not.toHaveBeenCalled();
    await rerender(<Input label="Nazwa" value="" status="default" helperText="Maks. 40 znaków" />);
    await rerender(<Input label="Nazwa" value="" status="error" helperText="Nazwa jest wymagana." />);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Nazwa jest wymagana.');
    announce.mockRestore();
  });

  it('colours the success message with status.success', async () => {
    await renderUi(<Input label="Nazwa" value="x" status="success" helperText="Nazwa jest dostępna." testID="in" />);
    expect(screen.getByTestId('in-helper')).toHaveStyle({ color: lightTheme.colors.status.success });
  });

  it('uses the token placeholder colour and allows font scaling', async () => {
    await renderUi(<Input label="Nazwa" value="" placeholder="np. English Coach" />);
    const field = screen.getByLabelText('Nazwa');
    expect(field).toHaveProp('placeholderTextColor', lightTheme.colors.text.secondary);
    expect(field).not.toHaveProp('allowFontScaling', false);
  });

  it('does not truncate long labels or helper text', async () => {
    const label = 'Imię i nazwisko nauczyciela prowadzącego zajęcia z konwersacji w języku angielskim';
    const helper = 'Wpisz pełne imię i nazwisko, tak jak ma się wyświetlać w kalendarzu sesji.';
    await renderUi(<Input label={label} value="" helperText={helper} />);
    expect(screen.getByText(label)).not.toHaveProp('numberOfLines');
    expect(screen.getByText(helper)).not.toHaveProp('numberOfLines');
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveInputAppearance (%s theme)', (_scheme, theme: Theme) => {
  const c = theme.colors;
  const base = { status: 'default', disabled: false, readOnly: false, loading: false, focused: false } as const;

  it('maps Default to surface.default, border.subtle 1 px, text.secondary helper', () => {
    expect(resolveInputAppearance(base, theme)).toEqual({
      fieldKey: 'default',
      helperKey: 'neutral',
      label: c.text.primary,
      value: c.text.primary,
      placeholder: c.text.secondary,
      fieldBackground: c.surface.default,
      border: c.border.subtle,
      borderWidth: theme.borderWidth.hairline,
      helper: c.text.secondary,
      editable: true,
    });
  });

  it('maps Focused to feedback.focus 2 px', () => {
    const a = resolveInputAppearance({ ...base, focused: true }, theme);
    expect(a.fieldKey).toBe('focused');
    expect(a.border).toBe(c.feedback.focus);
    expect(a.borderWidth).toBe(theme.borderWidth.focus);
  });

  it('maps Error to status.error border and helper; keeps the error colour while focused', () => {
    const a = resolveInputAppearance({ ...base, status: 'error' }, theme);
    expect(a.border).toBe(c.status.error);
    expect(a.helper).toBe(c.status.error);
    const f = resolveInputAppearance({ ...base, status: 'error', focused: true }, theme);
    expect(f.fieldKey).toBe('errorFocused');
    expect(f.border).toBe(c.status.error);
    expect(f.borderWidth).toBe(theme.borderWidth.focus);
  });

  it('maps Success to a status.success helper with the default border', () => {
    const a = resolveInputAppearance({ ...base, status: 'success' }, theme);
    expect(a.helper).toBe(c.status.success);
    expect(a.border).toBe(c.border.subtle);
  });

  it('maps Disabled to surface.soft, never focused, not editable', () => {
    const a = resolveInputAppearance({ ...base, disabled: true, focused: true }, theme);
    expect(a.fieldKey).toBe('disabled');
    expect(a.fieldBackground).toBe(c.surface.soft);
    expect(a.border).toBe(c.border.subtle);
    expect(a.editable).toBe(false);
  });

  it('keeps Read-only and Loading visually equal to Default', () => {
    const def = resolveInputAppearance(base, theme);
    const ro = resolveInputAppearance({ ...base, readOnly: true }, theme);
    expect({ ...ro, editable: true }).toEqual(def);
    expect(ro.editable).toBe(false);
    expect(resolveInputAppearance({ ...base, loading: true }, theme)).toEqual(def);
  });

  it('builds styles from theme tokens and Figma metrics', () => {
    const styles = createInputStyles(theme);
    expect(styles.container).toMatchObject({ gap: theme.spacing[8] });
    expect(styles.label).toMatchObject({ ...theme.typography.labelSmall, color: c.text.primary });
    expect(styles.helper).toMatchObject(theme.typography.caption);
    expect(styles.field).toMatchObject({
      minHeight: theme.sizes.touchTarget,
      borderRadius: INPUT_FIELD_RADIUS,
      fontSize: theme.typography.bodySmall.fontSize,
      color: c.text.primary,
    });
    expect(styles.fields.default).toMatchObject({ padding: theme.spacing[12], borderColor: c.border.subtle });
    expect(styles.fields.focused).toMatchObject({ padding: theme.spacing[12] - 1, borderColor: c.feedback.focus });
    expect(styles.fields.disabled.backgroundColor).toBe(c.surface.soft);
    expect(styles.helpers.error.color).toBe(c.status.error);
    expect(styles.helpers.success.color).toBe(c.status.success);
  });
});

describe('Input on web (DS-QA-02)', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is editable by default and does not pass aria-readonly (RN-web would set readonly)', async () => {
    await renderUi(<Input label="Nazwa agenta" value="" />);
    const field = screen.getByLabelText('Nazwa agenta');
    expect(field).not.toHaveProp('aria-readonly');
    expect(field).toHaveProp('readOnly', false);
    expect(field).toHaveProp('editable', true);
  });

  it('passes aria-readonly only when read-only', async () => {
    await renderUi(<Input label="Klucz" value="sk-…" readOnly />);
    const field = screen.getByLabelText('Klucz');
    expect(field).toHaveProp('aria-readonly', true);
    expect(field).toHaveProp('readOnly', true);
  });
});
