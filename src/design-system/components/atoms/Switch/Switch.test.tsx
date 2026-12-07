import type { ReactElement, ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { Switch } from './Switch';
import { resolveSwitchAppearance, SWITCH_GLYPHS } from './Switch.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('Switch', () => {
  it('renders an accessible switch named by its label', async () => {
    await renderUi(<Switch label="Powiadomienia" value={false} />);
    const control = screen.getByRole('switch', { name: 'Powiadomienia' });
    expect(control).not.toBeChecked();
  });

  it('toggles immediately via onChange', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    const { rerender } = await renderUi(<Switch label="Powiadomienia" value={false} onChange={onChange} />);
    await user.press(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(true);

    await rerender(<Switch label="Powiadomienia" value onChange={onChange} />);
    expect(screen.getByRole('switch')).toBeChecked();
    await user.press(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('blocks presses when disabled', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderUi(<Switch label="Powiadomienia" value={false} disabled onChange={onChange} />);
    const control = screen.getByRole('switch');
    await user.press(control);
    expect(onChange).not.toHaveBeenCalled();
    expect(control).toBeDisabled();
  });

  it('renders the Figma On/Off glyphs', async () => {
    const { rerender } = await renderUi(<Switch label="P" value={false} testID="s" />);
    expect(screen.getByTestId('s-indicator', { includeHiddenElements: true })).toHaveTextContent(SWITCH_GLYPHS.off);
    await rerender(<Switch label="P" value testID="s" />);
    expect(screen.getByTestId('s-indicator', { includeHiddenElements: true })).toHaveTextContent(SWITCH_GLYPHS.on);
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveSwitchAppearance (%s theme)', (_scheme, theme: Theme) => {
  it('returns theme tokens for Off / On / Disabled', () => {
    const c = theme.colors;
    const base = { selected: false, disabled: false, focusVisible: false };
    expect(resolveSwitchAppearance(base, theme).indicator).toBe(c.action.accent);
    expect(resolveSwitchAppearance({ ...base, selected: true }, theme).background).toBe(c.surface.soft);
    expect(resolveSwitchAppearance({ ...base, disabled: true }, theme)).toMatchObject({
      background: c.surface.default,
      indicator: c.text.secondary,
      label: c.text.primary,
    });
  });
});
