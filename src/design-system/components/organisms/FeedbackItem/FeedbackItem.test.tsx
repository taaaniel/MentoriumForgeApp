import type { ReactElement, ReactNode } from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider, type Theme } from '../../../themes';
import { FeedbackItem } from './FeedbackItem';
import { resolveFeedbackItemColors } from './FeedbackItem.styles';

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}
const renderUi = (ui: ReactElement) => render(ui, { wrapper: Wrapper });

describe('FeedbackItem', () => {
  it('labels provenance and pending decision with text and offers actions', async () => {
    const onAccept = jest.fn();
    const onReject = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <FeedbackItem eyebrow="Pamięć" title="Lubi podróże" provenance="ai" decision="pending" onAccept={onAccept} onReject={onReject} />,
    );
    expect(screen.getByText('Oryginał AI')).toBeOnTheScreen();
    expect(screen.getByText('Do zatwierdzenia')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Akceptuj' }));
    await user.press(screen.getByRole('button', { name: 'Odrzuć' }));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it('hides actions once decided', async () => {
    await renderUi(<FeedbackItem eyebrow="Fiszka" title="X" decision="accepted" onAccept={jest.fn()} />);
    expect(screen.getByText('Zaakceptowano')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Akceptuj' })).not.toBeOnTheScreen();
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('FeedbackItem tokens (%s)', (_name, theme: Theme) => {
  it('uses card tokens', () => {
    expect(resolveFeedbackItemColors(theme)).toEqual({
      background: theme.components.card.fill,
      border: theme.components.card.border,
      eyebrow: theme.colors.action.accent,
      title: theme.colors.text.primary,
      description: theme.colors.text.secondary,
    });
  });
});
