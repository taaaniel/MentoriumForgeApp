import type { ReactElement, ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider } from '../../../themes';
import type { Theme } from '../../../themes';
import { EmptyState } from './EmptyState';
import { createMessageCardStyles, resolveMessageCardColors } from './EmptyState.styles';

function LightThemeProvider({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}

const renderEmpty = (ui: ReactElement) => render(ui, { wrapper: LightThemeProvider });

describe('EmptyState', () => {
  it('renders eyebrow, title as header, and description', async () => {
    await renderEmpty(
      <EmptyState
        eyebrow="Stan początkowy"
        title="Zacznij od jednego celu"
        description="Mento pomoże Ci wybrać następny krok."
      />,
    );
    expect(screen.getByText('Stan początkowy')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Zacznij od jednego celu' })).toBeOnTheScreen();
    expect(screen.getByText('Mento pomoże Ci wybrać następny krok.')).toBeOnTheScreen();
  });

  it('omits optional parts and the action when not provided', async () => {
    await renderEmpty(<EmptyState title="Brak wyników" />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('renders a single action with the Button atom (primary by default)', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await renderEmpty(<EmptyState testID="empty" title="Brak celu" action={{ label: 'Wybierz cel', onPress }} />);
    const button = screen.getByRole('button', { name: 'Wybierz cel' });
    await user.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('empty-action-arrow')).not.toBeOnTheScreen();
  });

  it('does not truncate long copy', async () => {
    const long = 'Zacznij od jednego, konkretnego i mierzalnego celu nauki języka angielskiego';
    await renderEmpty(<EmptyState title={long} />);
    expect(screen.getByText(long)).not.toHaveProp('numberOfLines');
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('MessageCard tokens (%s theme)', (_scheme, theme: Theme) => {
  it('resolves semantic tokens', () => {
    expect(resolveMessageCardColors(theme)).toEqual({
      background: theme.colors.surface.default,
      border: theme.colors.border.subtle,
      eyebrow: theme.colors.action.accent,
      title: theme.colors.text.primary,
      description: theme.colors.text.secondary,
    });
  });

  it('applies Figma typography and card metrics', () => {
    const styles = createMessageCardStyles(theme);
    expect(styles.container).toMatchObject({
      borderRadius: theme.components.card.radius,
      paddingHorizontal: theme.components.card.padding,
      paddingVertical: 14,
      gap: 5,
    });
    expect(styles.eyebrow).toMatchObject(theme.typography.labelSmall);
    expect(styles.title).toMatchObject(theme.typography.titleMedium);
    expect(styles.description).toMatchObject(theme.typography.bodySmall);
  });
});

describe('EmptyState heading level (DS-QA-06)', () => {
  it('renders the title as a level-3 heading by default, overridable', async () => {
    const { rerender } = await renderEmpty(<EmptyState title="Brak agentów" />);
    expect(screen.getByRole('header', { name: 'Brak agentów' })).toHaveProp('aria-level', 3);
    await rerender(<EmptyState title="Brak agentów" headingLevel={2} />);
    expect(screen.getByRole('header', { name: 'Brak agentów' })).toHaveProp('aria-level', 2);
  });
});
