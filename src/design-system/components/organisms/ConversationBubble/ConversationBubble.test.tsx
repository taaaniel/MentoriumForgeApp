import type { ReactElement, ReactNode } from 'react';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { darkTheme, lightTheme, ThemeProvider, type Theme } from '../../../themes';
import { ConversationBubble } from './ConversationBubble';
import { resolveConversationBubbleColors } from './ConversationBubble.styles';

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ThemeProvider preference="light">{children}</ThemeProvider>;
}
const renderUi = (ui: ReactElement) => render(ui, { wrapper: Wrapper });

describe('ConversationBubble', () => {
  it('names the speaker before the message', async () => {
    await renderUi(<ConversationBubble testID="b" speaker="agent" speakerName="English Coach" message="Hello!" />);
    expect(screen.getByTestId('b-content')).toHaveAccessibleName('English Coach: Hello!');
  });

  it('shows the pending placeholder as busy', async () => {
    await renderUi(<ConversationBubble testID="b" speaker="agent" speakerName="Coach" message="" status="pending" />);
    expect(screen.getByText('Pisze odpowiedź…')).toBeOnTheScreen();
    expect(screen.getByTestId('b-content')).toBeBusy();
  });

  it('offers retry for a failed reply', async () => {
    const onRetry = jest.fn();
    const user = userEvent.setup();
    await renderUi(
      <ConversationBubble speaker="agent" speakerName="Coach" message="" status="failed" errorText="Timeout" onRetry={onRetry} />,
    );
    expect(screen.getByText('Nie udało się: Timeout')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Ponów' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('long press and the accessibility action both trigger onLongPress', async () => {
    const onLongPress = jest.fn();
    await renderUi(<ConversationBubble testID="b" speaker="learner" speakerName="Ty" message="Hi" onLongPress={onLongPress} />);
    await fireEvent(screen.getByTestId('b-content'), 'longPress');
    await fireEvent(screen.getByTestId('b-content'), 'accessibilityAction', { nativeEvent: { actionName: 'longpress' } });
    expect(onLongPress).toHaveBeenCalledTimes(2);
  });

  it('shows the user comment', async () => {
    await renderUi(<ConversationBubble speaker="learner" speakerName="Ty" message="Hi" comment="Ważne" />);
    expect(screen.getByText('Twój komentarz: Ważne')).toBeOnTheScreen();
  });
});

describe.each([
  ['light', lightTheme],
  ['dark', darkTheme],
] as const)('ConversationBubble tokens (%s)', (_name, theme: Theme) => {
  it('maps speakers to Figma roles', () => {
    expect(resolveConversationBubbleColors('agent', theme)).toMatchObject({
      background: theme.colors.surface.soft,
      speaker: theme.colors.action.accent,
      message: theme.colors.text.primary,
    });
    expect(resolveConversationBubbleColors('learner', theme)).toMatchObject({
      background: theme.colors.navigation.base,
      message: theme.colors.text.onTeal,
    });
  });
});
