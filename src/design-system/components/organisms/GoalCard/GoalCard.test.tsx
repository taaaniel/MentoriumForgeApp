import type { ReactElement, ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider, type Theme } from '../../../themes';
import { GoalCard } from './GoalCard';
import { createGoalCardStyles, resolveGoalCardColors } from './GoalCard.styles';

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}
const renderUi = (ui: ReactElement) => render(ui, { wrapper: Wrapper });

describe('GoalCard', () => {
  it('renders a summary and fires actions', async () => {
    const accept = jest.fn();
    const reject = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <GoalCard
        eyebrow="Cel aktywny"
        title="Osiągnąć poziom C1"
        description="Język angielski"
        statusLabel="Do akceptacji"
        primaryAction={{ label: 'Zaakceptuj', onPress: accept }}
        secondaryActions={[{ label: 'Odrzuć', onPress: reject }]}
      />,
    );
    expect(screen.getByLabelText('Cel aktywny, Osiągnąć poziom C1, Język angielski, Do akceptacji')).toBeOnTheScreen();
    expect(screen.getByText('Do akceptacji')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Zaakceptuj' }));
    await user.press(screen.getByRole('button', { name: 'Odrzuć' }));
    expect(accept).toHaveBeenCalledTimes(1);
    expect(reject).toHaveBeenCalledTimes(1);
  });

  it('becomes a button when onPress is given', async () => {
    const open = jest.fn();
    const user = userEvent.setup();
    await renderUi(<GoalCard title="Cel" onPress={open} />);
    await user.press(screen.getByRole('button', { name: 'Cel' }));
    expect(open).toHaveBeenCalledTimes(1);
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('GoalCard tokens (%s)', (_name, theme: Theme) => {
  it('uses card and text tokens', () => {
    expect(resolveGoalCardColors(theme)).toEqual({
      background: theme.components.card.fill,
      border: theme.components.card.border,
      eyebrow: theme.colors.action.accent,
      title: theme.colors.text.primary,
      description: theme.colors.text.secondary,
      shadow: theme.elevation[8],
    });
    const styles = createGoalCardStyles(theme);
    expect(styles.title).toMatchObject(theme.typography.titleMedium);
    expect(styles.card).toMatchObject({ borderRadius: theme.components.card.radius });
  });
});
