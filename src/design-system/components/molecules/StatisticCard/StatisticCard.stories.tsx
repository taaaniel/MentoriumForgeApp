import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { StatisticCard } from './StatisticCard';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (StatisticCard 4:22988). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Molecules/StatisticCard',
  component: StatisticCard,
  // Figma draws the component at 240 px wide (4:22988).
  decorators: [
    (Story) => (
      <View style={{ width: 240 }}>
        <Story />
      </View>
    ),
  ],
  args: {
    label: 'Rekord: 16 dni',
    value: '12 dni',
    caption: 'Seria nauki',
    variant: 'card',
  },
  argTypes: {
    variant: { control: 'select', options: ['card', 'tile'] },
    icon: { control: 'select', options: [undefined, 'streak', 'learning', 'progress'] },
    label: { control: 'text' },
    value: { control: 'text' },
    caption: { control: 'text' },
  },
  parameters: {
    ...figma('4:22988'),
    docs: {
      description: {
        component:
          'Figma component "StatisticCard" (4:22988), handoff 4:25293. Card layout: eyebrow (Label Small, accent) · value (H3) · caption (Body Small). Compact = Dashboard metric tile (13:1818). Not interactive; one accessible summary.',
      },
    },
  },
} satisfies Meta<typeof StatisticCard>;

export default meta;

type Story = StoryObj<typeof meta>;

// Handoff story names (4:25293): Default, Empty, Compact, LongValue
export const Default: Story = {};
export const Empty: Story = {
  args: { label: 'Seria', value: undefined, caption: 'Zacznij pierwszą lekcję' },
};
export const Compact: Story = {
  args: { variant: 'tile', icon: 'streak', label: 'Seria', value: '12 dni', caption: undefined },
  decorators: [
    (Story) => (
      <View style={{ width: 109 }}>
        <Story />
      </View>
    ),
  ],
  parameters: figma('13:1819'),
};
export const LongValue: Story = {
  args: {
    label: 'Łączny czas nauki w tym semestrze',
    value: '1 250 godzin 45 minut',
    caption: 'Najdłuższa seria nauki w historii konta użytkownika',
  },
};

// Dashboard usage — dark dashboard metric row (4:23909) uses the card layout
export const DashboardRow: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 10, width: '100%', maxWidth: 348 }}>
      <View style={{ flex: 1 }}>
        <StatisticCard variant="tile" icon="streak" label="Seria" value="12 dni" />
      </View>
      <View style={{ flex: 1 }}>
        <StatisticCard variant="tile" icon="learning" label="Nauka dziś" value="35 min" />
      </View>
      <View style={{ flex: 1 }}>
        <StatisticCard variant="tile" icon="progress" label="Postęp" value="77%" />
      </View>
    </View>
  ),
  decorators: [(Story) => <Story />],
  parameters: figma('13:1818'),
};

export const EN: Story = { args: { label: 'Record: 16 days', value: '12 days', caption: 'Learning streak' } };

export const DarkTheme: Story = {
  args: { label: 'SERIA', value: '12 dni', caption: 'Z rzędu' },
  parameters: { ...figma('4:23909'), theme: 'dark' },
};
