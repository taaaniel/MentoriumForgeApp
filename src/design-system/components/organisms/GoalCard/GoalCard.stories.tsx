import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { GoalCard } from './GoalCard';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';
const figma = { design: { type: 'figma', url: `${FIGMA_FILE}?node-id=4-22980` }, figmaNodeId: '4:22980' };
const noop = () => undefined;

const meta = {
  title: 'Organisms/GoalCard',
  component: GoalCard,
  decorators: [
    (Story) => (
      <View style={{ width: 350 }}>
        <Story />
      </View>
    ),
  ],
  args: { eyebrow: 'Cel aktywny', title: 'Osiągnąć poziom C1', description: 'Język angielski • 72%' },
  parameters: figma,
} satisfies Meta<typeof GoalCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithActions: Story = {
  args: {
    eyebrow: 'Propozycja agenta',
    statusLabel: 'Do akceptacji',
    statusTone: 'warning',
    primaryAction: { label: 'Zaakceptuj', onPress: noop },
    secondaryActions: [{ label: 'Odrzuć', onPress: noop }],
  },
};
export const Pressable: Story = { args: { onPress: noop } };
export const LongText: Story = {
  args: {
    eyebrow: 'Cel długoterminowy do końca roku akademickiego',
    title: 'Przygotować się do rozmowy rekrutacyjnej na stanowisko Senior Frontend Developer w międzynarodowej firmie',
    description: 'React, TypeScript, architektura aplikacji, wydajność i dostępność, rozmowa po angielsku.',
  },
};
export const DarkTheme: Story = { parameters: { ...figma, theme: 'dark' } };
