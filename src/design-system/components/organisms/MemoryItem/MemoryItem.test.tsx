import type { ReactElement, ReactNode } from 'react';
import { Text } from 'react-native';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import { MemoryItem } from './MemoryItem';
import { createMemoryItemStyles, MEMORY_ITEM_PADDING_VERTICAL, resolveMemoryItemAppearance } from './MemoryItem.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderUi = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('MemoryItem', () => {
  it('renders eyebrow, title, description and badges', async () => {
    await renderUi(
      <MemoryItem
        eyebrow="Propozycja AI"
        title="Preferencje językowe"
        description="Zapisuj poprawki z krótkim przykładem."
        badges={[{ label: 'Do zatwierdzenia', status: 'warning' }]}
      />,
    );
    expect(screen.getByText('Propozycja AI')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Preferencje językowe' })).toBeOnTheScreen();
    expect(screen.getByText('Zapisuj poprawki z krótkim przykładem.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Do zatwierdzenia')).toBeOnTheScreen();
  });

  it('is not a button itself; every action is a separately named button', async () => {
    const approve = jest.fn();
    const reject = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <MemoryItem
        eyebrow="Propozycja AI"
        title="Błąd"
        description="since / for"
        testID="memory"
        actions={[
          { key: 'approve', label: 'Zatwierdź', onPress: approve, accessibilityLabel: 'Zatwierdź: since / for' },
          { key: 'reject', label: 'Odrzuć', onPress: reject },
        ]}
      />,
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);
    await user.press(screen.getByRole('button', { name: 'Zatwierdź: since / for' }));
    await user.press(screen.getByTestId('memory-action-reject'));
    expect(approve).toHaveBeenCalledTimes(1);
    expect(reject).toHaveBeenCalledTimes(1);
  });

  it('does not call a disabled action', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <MemoryItem eyebrow="E" title="T" actions={[{ key: 'pin', label: 'Przypnij', onPress, disabled: true }]} />,
    );
    await user.press(screen.getByRole('button', { name: 'Przypnij' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('replaces description, badges and actions with the editor', async () => {
    await renderUi(
      <MemoryItem
        eyebrow="E"
        title="T"
        description="old"
        badges={[{ label: 'B' }]}
        actions={[{ key: 'edit', label: 'Edytuj', onPress: jest.fn() }]}
        editor={<Text>editor</Text>}
      />,
    );
    expect(screen.getByText('editor')).toBeOnTheScreen();
    expect(screen.queryByText('old')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });
});

describe('MemoryItem tokens', () => {
  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ] as const)('maps to %s theme tokens', (_name, theme) => {
    const a = resolveMemoryItemAppearance(theme);
    expect(a.background).toBe(theme.components.card.fill);
    expect(a.border).toBe(theme.components.card.border);
    expect(a.eyebrow).toBe(theme.colors.action.accent);
    expect(a.title).toBe(theme.colors.text.primary);
    expect(a.description).toBe(theme.colors.text.secondary);
    const styles = createMemoryItemStyles(theme);
    expect(styles.container.borderRadius).toBe(theme.components.card.radius);
    expect(styles.container.paddingVertical).toBe(MEMORY_ITEM_PADDING_VERTICAL);
    expect(styles.title.fontSize).toBe(theme.typography.titleMedium.fontSize);
  });
});
