import type { ReactElement, ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';

import { ThemeProvider } from '../../../themes';
import { HabitCard } from './HabitCard';

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}
const renderUi = (ui: ReactElement) => render(ui, { wrapper: Wrapper });

describe('HabitCard', () => {
  it('renders summary with streak text and fires the primary action', async () => {
    const done = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <HabitCard
        eyebrow="Do zrobienia"
        title="English Coach"
        description="Dzisiaj · 20 min"
        statusLabel="Seria: 3 dni"
        primaryAction={{ label: 'Zrobione', onPress: done }}
      />,
    );
    expect(screen.getByLabelText('Do zrobienia, English Coach, Dzisiaj · 20 min, Seria: 3 dni')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Zrobione' }));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('toggles active state', async () => {
    const change = jest.fn();
    const user = userEvent.setup();
    await renderUi(<HabitCard title="Nawyk" activeToggle={{ label: 'Aktywny', value: true, onChange: change }} />);
    await user.press(screen.getByLabelText('Aktywny'));
    expect(change).toHaveBeenCalledWith(false);
  });
});
