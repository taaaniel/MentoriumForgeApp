import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { HabitCard } from './HabitCard';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';
const figma = { design: { type: 'figma', url: `${FIGMA_FILE}?node-id=4-22984` }, figmaNodeId: '4:22984' };
const noop = () => undefined;

const meta = {
  title: 'Organisms/HabitCard',
  component: HabitCard,
  decorators: [
    (Story) => (
      <View style={{ width: 350 }}>
        <Story />
      </View>
    ),
  ],
  args: { eyebrow: 'Do zrobienia', title: 'Frontend Interview', description: 'Dzisiaj · 20 min' },
  parameters: figma,
} satisfies Meta<typeof HabitCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Done: Story = { args: { eyebrow: 'Zrobione', statusLabel: 'Seria: 5 dni', statusTone: 'success' } };
export const WithActions: Story = {
  args: {
    statusLabel: 'Seria: 2 dni',
    primaryAction: { label: 'Oznacz jako zrobione', onPress: noop },
    secondaryActions: [{ label: 'Edytuj', onPress: noop }],
  },
};
function ToggleDemo() {
  const [value, setValue] = useState(true);
  return (
    <HabitCard
      title="English Coach"
      description="Codziennie o 18:00 · 20 min"
      activeToggle={{ label: 'Aktywny', value, onChange: setValue }}
    />
  );
}
export const WithToggle: Story = { render: () => <ToggleDemo /> };
export const LongText: Story = {
  args: {
    title: 'Codzienna rozmowa przygotowująca do rozmowy rekrutacyjnej na stanowisko Senior Frontend Developer',
    description: 'Dzisiaj · 20 minut · przypomnienie o 18:00 z agentem English Coach',
  },
};
export const DarkTheme: Story = { parameters: { ...figma, theme: 'dark' } };
