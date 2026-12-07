import { render, screen } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';

import { ThemeProvider } from '../../../themes';
import { Flashcard } from './Flashcard';

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}
const renderUi = (ui: ReactElement) => render(ui, { wrapper: Wrapper });

describe('Flashcard', () => {
  it('shows only the question until revealed', async () => {
    await renderUi(<Flashcard deckLabel="English" prompt="come up with" answer="wymyślić" />);
    expect(screen.getByText('come up with')).toBeOnTheScreen();
    expect(screen.queryByText('wymyślić')).toBeNull();
  });

  it('reveals answer and notes', async () => {
    await renderUi(<Flashcard prompt="come up with" answer="wymyślić" extra="We need to come up with a plan." revealed />);
    expect(screen.getByText('wymyślić')).toBeOnTheScreen();
    expect(screen.getByText('We need to come up with a plan.')).toBeOnTheScreen();
    expect(screen.getByLabelText(/Odpowiedź: wymyślić/)).toBeOnTheScreen();
  });

  it('renders code cards with language label', async () => {
    await renderUi(<Flashcard kind="code" codeLanguage="typescript" deckLabel="TS" prompt="const x: number = 1;" />);
    expect(screen.getByText('TS · typescript')).toBeOnTheScreen();
    expect(screen.getByText('const x: number = 1;')).toBeOnTheScreen();
  });
});
