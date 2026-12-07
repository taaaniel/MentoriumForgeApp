import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { FeedbackItem } from './FeedbackItem';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});
const noop = () => undefined;

const meta = {
  title: 'Organisms/FeedbackItem',
  component: FeedbackItem,
  decorators: [
    (Story) => (
      <View style={{ width: 350 }}>
        <Story />
      </View>
    ),
  ],
  args: {
    eyebrow: 'Sugestia Mento',
    title: 'Czas przyszły',
    description: 'Przećwicz różnicę: will vs. going to.',
  },
  parameters: figma('4:23008'),
} satisfies Meta<typeof FeedbackItem>;

export default meta;
type Story = StoryObj<typeof meta>;

// Handoff story names (4:25383): OriginalAI, UserEdited, Accepted, Rejected
export const OriginalAI: Story = {
  args: { eyebrow: 'Do zatwierdzenia', title: 'Pamięć agenta', provenance: 'ai', decision: 'pending', onAccept: noop, onReject: noop },
};
export const UserEdited: Story = { args: { provenance: 'user', decision: 'pending', onAccept: noop, onReject: noop } };
export const Accepted: Story = { args: { eyebrow: 'Proponowana fiszka', title: 'I’m going to…', decision: 'accepted' } };
export const Rejected: Story = { args: { decision: 'rejected' } };
export const DarkTheme: Story = { args: { provenance: 'ai', decision: 'pending', onAccept: noop, onReject: noop }, parameters: { theme: 'dark' } };
