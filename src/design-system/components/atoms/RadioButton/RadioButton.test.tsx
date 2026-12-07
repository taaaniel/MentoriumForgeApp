import type { ReactElement, ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { RadioButton } from './RadioButton';
import { RADIO_BUTTON_GLYPHS, resolveRadioButtonAppearance } from './RadioButton.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('RadioButton', () => {
  it('renders an accessible radio named by its label', async () => {
    await renderUi(<RadioButton label="Poziom podstawowy" selected={false} />);
    const radio = screen.getByRole('radio', { name: 'Poziom podstawowy' });
    expect(radio).not.toBeChecked();
    expect(radio).not.toBeSelected();
  });

  it('calls onChange(true) when an unselected radio is pressed', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderUi(<RadioButton label="Poziom" selected={false} onChange={onChange} />);
    await user.press(screen.getByRole('radio'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('does not call onChange when already selected (exclusive choice)', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderUi(<RadioButton label="Poziom" selected onChange={onChange} />);
    await user.press(screen.getByRole('radio'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('blocks presses when disabled', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderUi(<RadioButton label="Poziom" selected={false} disabled onChange={onChange} />);
    const radio = screen.getByRole('radio');
    await user.press(radio);
    expect(onChange).not.toHaveBeenCalled();
    expect(radio).toBeDisabled();
  });

  it('exposes checked and selected state when selected', async () => {
    await renderUi(<RadioButton label="Poziom" selected testID="r" />);
    const radio = screen.getByRole('radio');
    expect(radio).toBeChecked();
    expect(radio).toBeSelected();
    expect(screen.getByTestId('r-indicator', { includeHiddenElements: true })).toHaveTextContent(
      RADIO_BUTTON_GLYPHS.on,
    );
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveRadioButtonAppearance (%s theme)', (_scheme, theme: Theme) => {
  it('returns theme tokens for each Figma state', () => {
    const c = theme.colors;
    const base = { selected: false, disabled: false, focusVisible: false };
    expect(resolveRadioButtonAppearance(base, theme).background).toBe(c.surface.default);
    expect(resolveRadioButtonAppearance({ ...base, selected: true }, theme).background).toBe(c.surface.soft);
    expect(resolveRadioButtonAppearance({ ...base, disabled: true }, theme).indicator).toBe(c.text.secondary);
  });
});
