import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { ConversationBubble } from './ConversationBubble';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Organisms/ConversationBubble',
  component: ConversationBubble,
  decorators: [
    (Story) => (
      <View style={{ width: 358 }}>
        <Story />
      </View>
    ),
  ],
  args: {
    speaker: 'agent',
    speakerName: 'English Coach',
    message: 'Hi Tomek! Today let’s talk about your career plans. What would you like to achieve in the next 2–3 years?',
    status: 'complete',
  },
  argTypes: {
    speaker: { control: 'select', options: ['agent', 'learner'] },
    status: { control: 'select', options: ['complete', 'pending', 'failed', 'cancelled'] },
  },
  parameters: figma('4:23045'),
} satisfies Meta<typeof ConversationBubble>;

export default meta;
type Story = StoryObj<typeof meta>;

// Handoff story names (4:25509): Agent, Learner, LongText, Offline, DarkTheme
export const Agent: Story = { parameters: figma('4:23039') };
export const Learner: Story = {
  args: {
    speaker: 'learner',
    speakerName: 'Ty',
    message: 'I want to become a senior frontend developer and maybe work in an international team.',
  },
  parameters: figma('4:23042'),
};
export const LongText: Story = {
  args: {
    message:
      'Błąd: z określeniem „last year” używamy Past Simple, nie Present Perfect. ✅ Correct: I went to Paris last year. Powtórz proszę poprawne zdanie — konstantynopolitańczykowianeczka.',
    comment: 'Chcę więcej takich korekt w kolejnych lekcjach.',
  },
};
export const Offline: Story = {
  args: { message: '', status: 'failed', errorText: 'Brak połączenia z siecią.', onRetry: () => undefined },
};
export const Pending: Story = { args: { message: '', status: 'pending' } };
export const DarkTheme: Story = {
  render: (args) => (
    <View style={{ gap: 12 }}>
      <ConversationBubble {...args} />
      <ConversationBubble speaker="learner" speakerName="Ty" message="Sounds good, let’s start!" />
    </View>
  ),
  parameters: { theme: 'dark' },
};
