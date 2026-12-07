import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { AgentCard } from './AgentCard';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});
const noop = () => undefined;

const meta = {
  title: 'Organisms/AgentCard',
  component: AgentCard,
  decorators: [
    (Story) => (
      <View style={{ width: 350 }}>
        <Story />
      </View>
    ),
  ],
  args: {
    eyebrow: 'B2 → C1',
    title: 'English Coach',
    description: 'Konwersacje, gramatyka, chunki',
    primaryAction: { label: 'Rozpocznij rozmowę', onPress: noop },
    secondaryActions: [
      { label: 'Edytuj', onPress: noop },
      { label: 'Więcej', onPress: noop, kind: 'ghost' },
    ],
  },
  parameters: figma('4:22976'),
} satisfies Meta<typeof AgentCard>;

export default meta;
type Story = StoryObj<typeof meta>;

// Handoff story names (4:25239): Default, Loading, Offline, LongText, DarkTheme
export const Default: Story = {};
export const Loading: Story = { args: { loading: true, loadingLabel: 'Ładowanie agenta' } };
export const Offline: Story = { args: { offline: true } };
export const ActiveSession: Story = {
  args: {
    statusLabel: 'Sesja w toku',
    statusTone: 'warning',
    primaryAction: { label: 'Wznów rozmowę', onPress: noop },
  },
};
export const LongText: Story = {
  args: {
    eyebrow: 'Poziom średniozaawansowany → zaawansowany',
    title: 'Przygotowanie do rozmowy rekrutacyjnej na stanowisko Senior Frontend Developer',
    description: 'React, Angular, JavaScript, TypeScript, architektura aplikacji, wydajność i dostępność.',
  },
};
export const DarkTheme: Story = { parameters: { ...figma('4:22976'), theme: 'dark' } };
