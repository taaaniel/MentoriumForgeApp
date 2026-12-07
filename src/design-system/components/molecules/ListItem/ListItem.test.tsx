import type { ReactElement, ReactNode } from 'react';
import { Platform, Text } from 'react-native';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { Switch } from '../../atoms/Switch';
import { ListItem } from './ListItem';
import {
  CONTENT_ROW_PADDING_VERTICAL,
  CONTENT_ROW_TEXT_GAP,
  createContentRowStyles,
  resolveContentRowAppearance,
} from './ListItem.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

const fixture = { eyebrow: 'Kalendarz', title: 'English Coach', description: 'Dzisiaj, 18:00 · 20 min' };

describe('ListItem', () => {
  it('renders eyebrow, title and description', async () => {
    await renderUi(<ListItem {...fixture} />);
    expect(screen.getByText('Kalendarz')).toBeOnTheScreen();
    expect(screen.getByText('English Coach')).toBeOnTheScreen();
    expect(screen.getByText('Dzisiaj, 18:00 · 20 min')).toBeOnTheScreen();
  });

  it('is a button named "title, description" when pressable, and calls onPress', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(<ListItem {...fixture} onPress={onPress} />);
    const row = screen.getByRole('button', { name: 'English Coach, Dzisiaj, 18:00 · 20 min' });
    await user.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('has no button role when not pressable', async () => {
    await renderUi(<ListItem {...fixture} testID="row" />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    expect(screen.getByTestId('row')).toHaveProp('accessibilityLabel', 'English Coach, Dzisiaj, 18:00 · 20 min');
  });

  it('blocks presses and exposes disabled', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(<ListItem {...fixture} onPress={onPress} disabled />);
    const row = screen.getByRole('button');
    await user.press(row);
    expect(onPress).not.toHaveBeenCalled();
    expect(row).toBeDisabled();
    expect(screen.getByText('English Coach')).toHaveStyle({ color: lightTheme.colors.text.secondary });
  });

  it('exposes selected state and the provisional selected fill', async () => {
    await renderUi(<ListItem {...fixture} onPress={jest.fn()} selected />);
    const row = screen.getByRole('button');
    expect(row).toBeSelected();
    expect(row).toHaveStyle({ backgroundColor: lightTheme.colors.surface.soft });
  });

  it('meets the 48 dp target and draws the keyboard focus ring', async () => {
    await renderUi(<ListItem {...fixture} onPress={jest.fn()} />);
    const row = screen.getByRole('button');
    expect(row).toHaveStyle({ minHeight: 48 });
    const ring = { outlineColor: lightTheme.colors.feedback.focus, outlineWidth: lightTheme.borderWidth.focusRing };
    expect(row).not.toHaveStyle(ring);
    await fireEvent(row, 'focus');
    expect(row).toHaveStyle(ring);
    await fireEvent(row, 'blur');
    expect(row).not.toHaveStyle(ring);
  });

  it('renders the optional chevron hidden from assistive technology', async () => {
    await renderUi(<ListItem {...fixture} onPress={jest.fn()} showChevron testID="row" />);
    expect(screen.queryByTestId('row-chevron')).not.toBeOnTheScreen();
    expect(screen.getByTestId('row-chevron', { includeHiddenElements: true })).toBeTruthy();
  });

  it('hides the decorative leading icon from assistive technology', async () => {
    await renderUi(<ListItem {...fixture} leading={<Text>ikona</Text>} />);
    expect(screen.queryByText('ikona')).not.toBeOnTheScreen();
    expect(screen.getByText('ikona', { includeHiddenElements: true })).toBeTruthy();
  });

  it('keeps a trailing control separately focusable and the row not pressable', async () => {
    const onChange = jest.fn();
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <ListItem
        title="Powiadomienia"
        onPress={onPress}
        control={<Switch accessibilityLabel="Powiadomienia" value={false} onChange={onChange} />}
      />,
    );
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('switch', { name: 'Powiadomienia' }));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not truncate long text', async () => {
    const long = 'Konwersacje biznesowe w języku angielskim dla zaawansowanych, także w weekendy';
    await renderUi(<ListItem title={long} description={long} />);
    for (const node of screen.getAllByText(long)) expect(node).not.toHaveProp('numberOfLines');
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('resolveContentRowAppearance (%s theme)', (_scheme, theme: Theme) => {
  const c = theme.colors;
  const base = { selected: false, disabled: false, pressed: false, focusVisible: false };

  it('maps Default to card tokens and Figma text roles', () => {
    expect(resolveContentRowAppearance(base, theme)).toEqual({
      key: 'default',
      background: theme.components.card.fill,
      border: c.border.subtle,
      eyebrow: c.action.accent,
      title: c.text.primary,
      description: c.text.secondary,
      chevron: c.action.accent,
      pressed: false,
      focusRing: false,
    });
    expect(theme.components.card.fill).toBe(c.surface.default);
  });

  it('maps Selected to surface.soft (provisional)', () => {
    const a = resolveContentRowAppearance({ ...base, selected: true }, theme);
    expect(a.key).toBe('selected');
    expect(a.background).toBe(c.surface.soft);
  });

  it('maps Disabled to text.secondary, never pressed or focused', () => {
    const a = resolveContentRowAppearance({ selected: true, disabled: true, pressed: true, focusVisible: true }, theme);
    expect(a.key).toBe('disabled');
    expect([a.eyebrow, a.title, a.description, a.chevron]).toEqual(Array(4).fill(c.text.secondary));
    expect(a.pressed).toBe(false);
    expect(a.focusRing).toBe(false);
  });

  it('builds styles from theme tokens and Figma metrics', () => {
    const styles = createContentRowStyles(theme);
    expect(styles.container).toMatchObject({
      minHeight: theme.sizes.touchTarget,
      paddingHorizontal: theme.components.card.padding,
      paddingVertical: CONTENT_ROW_PADDING_VERTICAL,
      borderRadius: theme.components.card.radius,
      borderWidth: theme.borderWidth.hairline,
      gap: theme.spacing[12],
    });
    expect(styles.texts).toMatchObject({ gap: CONTENT_ROW_TEXT_GAP });
    expect(styles.eyebrow).toMatchObject(theme.typography.labelSmall);
    expect(styles.title).toMatchObject(theme.typography.titleMedium);
    expect(styles.description).toMatchObject(theme.typography.bodySmall);
    expect(styles.pressed.opacity).toBe(theme.opacity.pressed);
    expect(styles.focusRing.outlineColor).toBe(c.feedback.focus);
    expect(styles.appearances.selected.container.backgroundColor).toBe(c.surface.soft);
    expect(styles.appearances.default.eyebrow.color).toBe(c.action.accent);
  });
});

describe('ListItem web ARIA (DS-QA-09)', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('exposes selected as aria-pressed, not aria-current', async () => {
    await renderUi(<ListItem title="English Coach" onPress={jest.fn()} selected />);
    const row = screen.getByRole('button');
    expect(row).toHaveProp('aria-pressed', true);
    expect(row).not.toHaveProp('aria-current');
  });

  it('exposes current as aria-current', async () => {
    await renderUi(<ListItem title="English Coach" onPress={jest.fn()} current />);
    const row = screen.getByRole('button');
    expect(row).toHaveProp('aria-current', true);
    expect(row).not.toHaveProp('aria-pressed');
  });
});
