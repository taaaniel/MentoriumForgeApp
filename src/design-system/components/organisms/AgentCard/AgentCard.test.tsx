import type { ReactElement, ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider, type Theme } from '../../../themes';
import { AgentCard, AGENT_CARD_OFFLINE_LABEL } from './AgentCard';
import { createAgentCardStyles, resolveAgentCardColors } from './AgentCard.styles';

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}
const renderUi = (ui: ReactElement) => render(ui, { wrapper: Wrapper });

describe('AgentCard', () => {
  it('renders the summary and fires actions', async () => {
    const start = jest.fn();
    const edit = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <AgentCard
        eyebrow="B2 → C1"
        title="English Coach"
        description="Rozmowy"
        primaryAction={{ label: 'Rozpocznij', onPress: start }}
        secondaryActions={[{ label: 'Edytuj', onPress: edit }]}
      />,
    );
    expect(screen.getByLabelText('B2 → C1, English Coach, Rozmowy')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Rozpocznij' }));
    await user.press(screen.getByRole('button', { name: 'Edytuj' }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(edit).toHaveBeenCalledTimes(1);
  });

  it('shows status as text', async () => {
    await renderUi(<AgentCard title="Coach" statusLabel="Sesja w toku" />);
    expect(screen.getByText('Sesja w toku')).toBeOnTheScreen();
  });

  it('blocks the primary action offline and explains why', async () => {
    const start = jest.fn();
    const user = userEvent.setup();
    await renderUi(<AgentCard title="Coach" offline primaryAction={{ label: 'Rozpocznij', onPress: start }} />);
    expect(screen.getByText(AGENT_CARD_OFFLINE_LABEL)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Rozpocznij' }));
    expect(start).not.toHaveBeenCalled();
  });

  it('renders a skeleton while loading', async () => {
    await renderUi(<AgentCard title="Coach" loading loadingLabel="Ładowanie agenta" />);
    expect(screen.queryByText('Coach')).not.toBeOnTheScreen();
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('AgentCard tokens (%s)', (_name, theme: Theme) => {
  it('uses card and text tokens', () => {
    expect(resolveAgentCardColors(theme)).toEqual({
      background: theme.components.card.fill,
      border: theme.components.card.border,
      eyebrow: theme.colors.action.accent,
      title: theme.colors.text.primary,
      description: theme.colors.text.secondary,
      shadow: theme.elevation[8],
    });
    const styles = createAgentCardStyles(theme);
    expect(styles.title).toMatchObject(theme.typography.titleMedium);
    expect(styles.card).toMatchObject({ borderRadius: theme.components.card.radius });
  });
});
