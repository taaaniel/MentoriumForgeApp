import type { ReactElement, ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { Switch } from '../../atoms/Switch';
import { SettingsItem } from './SettingsItem';
import { createSettingsItemStyles, resolveSettingsItemAppearance } from './SettingsItem.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

const fixture = { eyebrow: 'Ustawienia', title: 'Dostawcy AI i modele', description: 'Lokalne i chmurowe źródła' };

describe('SettingsItem', () => {
  it('renders category, label and current value', async () => {
    await renderUi(<SettingsItem {...fixture} />);
    expect(screen.getByText('Ustawienia')).toBeOnTheScreen();
    expect(screen.getByText('Dostawcy AI i modele')).toBeOnTheScreen();
    expect(screen.getByText('Lokalne i chmurowe źródła')).toBeOnTheScreen();
  });

  it('is a named destination that discloses its value, with a chevron by default', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(<SettingsItem {...fixture} onPress={onPress} testID="row" />);
    const row = screen.getByRole('button', { name: 'Dostawcy AI i modele, Lokalne i chmurowe źródła' });
    await user.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('row-chevron', { includeHiddenElements: true })).toBeTruthy();
  });

  it('can hide the chevron to match the bare Figma component', async () => {
    await renderUi(<SettingsItem {...fixture} onPress={jest.fn()} showChevron={false} testID="row" />);
    expect(screen.queryByTestId('row-chevron', { includeHiddenElements: true })).toBeNull();
  });

  it('is static and has no chevron when read-only', async () => {
    const onPress = jest.fn();
    await renderUi(<SettingsItem {...fixture} onPress={onPress} showChevron readOnly testID="row" />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('row-chevron', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByTestId('row')).toHaveProp(
      'accessibilityLabel',
      'Dostawcy AI i modele, Lokalne i chmurowe źródła',
    );
  });

  it('blocks presses when disabled and exposes selected', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(<SettingsItem {...fixture} onPress={onPress} disabled selected />);
    const row = screen.getByRole('button');
    await user.press(row);
    expect(onPress).not.toHaveBeenCalled();
    expect(row).toBeDisabled();
    expect(row).toBeSelected();
  });

  it('hosts a separately focusable switch without a chevron', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <SettingsItem
        title="Powiadomienia"
        testID="row"
        control={<Switch accessibilityLabel="Powiadomienia" value onChange={onChange} />}
      />,
    );
    await user.press(screen.getByRole('switch', { name: 'Powiadomienia' }));
    expect(onChange).toHaveBeenCalledWith(false);
    expect(screen.queryByTestId('row-chevron', { includeHiddenElements: true })).toBeNull();
  });

  it('applies card tokens and the 48 dp minimum', async () => {
    await renderUi(<SettingsItem {...fixture} onPress={jest.fn()} />);
    expect(screen.getByRole('button')).toHaveStyle({
      minHeight: 48,
      backgroundColor: lightTheme.components.card.fill,
      borderColor: lightTheme.colors.border.subtle,
    });
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveSettingsItemAppearance (%s theme)', (_scheme, theme: Theme) => {
  const c = theme.colors;
  it('returns theme tokens for Default and Selected', () => {
    const base = { selected: false, disabled: false, pressed: false, focusVisible: false };
    const a = resolveSettingsItemAppearance(base, theme);
    expect(a.background).toBe(c.surface.default);
    expect(a.eyebrow).toBe(c.action.accent);
    expect(a.title).toBe(c.text.primary);
    expect(a.description).toBe(c.text.secondary);
    expect(resolveSettingsItemAppearance({ ...base, selected: true }, theme).background).toBe(c.surface.soft);
  });

  it('builds styles from theme tokens', () => {
    const styles = createSettingsItemStyles(theme);
    expect(styles.container.borderRadius).toBe(theme.components.card.radius);
    expect(styles.appearances.disabled.title.color).toBe(c.text.secondary);
  });
});
