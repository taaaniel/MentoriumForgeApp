import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { ResourceBadge } from './ResourceBadge';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (ResourceBadge 4:23028). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Molecules/ResourceBadge',
  component: ResourceBadge,
  // City resource tiles are 81 px wide (13:1895).
  decorators: [
    (Story) => (
      <View style={{ width: 81 }}>
        <Story />
      </View>
    ),
  ],
  args: {
    resource: 'brass',
    amount: 1250,
    variant: 'tile',
  },
  argTypes: {
    resource: { control: 'select', options: ['brass', 'crystal', 'parchment', 'fire'] },
    variant: { control: 'select', options: ['tile', 'card'] },
    amount: { control: 'number' },
    name: { control: 'text' },
    eyebrow: { control: 'text' },
  },
  parameters: {
    ...figma('13:1895'),
    docs: {
      description: {
        component:
          'Figma component "ResourceBadge" (4:23028), handoff 4:25473; tile layout from City "Resource balance" (13:1894). Accessible name "<resource>: <amount>". Steam and Sovereign stories are pending design (no glyph in Figma).',
      },
    },
  },
} satisfies Meta<typeof ResourceBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

// Handoff story names (4:25473): Brass, Crystal, Parchment (Steam, Sovereign pending design)
export const Brass: Story = { parameters: figma('13:1895') };
export const Crystal: Story = { args: { resource: 'crystal', amount: 340 }, parameters: figma('13:1901') };
export const Parchment: Story = { args: { resource: 'parchment', amount: 680 }, parameters: figma('13:1908') };
// City screen usage (not in handoff story list)
export const Fire: Story = { args: { resource: 'fire', amount: 920 }, parameters: figma('13:1915') };

/** Component "ResourceBadge" as drawn on the Components page (240 px card). */
export const Card: Story = {
  args: { variant: 'card' },
  decorators: [
    (Story) => (
      <View style={{ width: 240 }}>
        <Story />
      </View>
    ),
  ],
  parameters: figma('4:23028'),
};

export const CityRow: Story = {
  render: () => (
    <View style={{ flexDirection: 'row', gap: 8, width: '100%', maxWidth: 348 }}>
      <View style={{ flex: 1 }}>
        <ResourceBadge resource="brass" amount={1250} />
      </View>
      <View style={{ flex: 1 }}>
        <ResourceBadge resource="crystal" amount={340} />
      </View>
      <View style={{ flex: 1 }}>
        <ResourceBadge resource="parchment" amount={680} />
      </View>
      <View style={{ flex: 1 }}>
        <ResourceBadge resource="fire" amount={920} />
      </View>
    </View>
  ),
  decorators: [(Story) => <Story />],
  parameters: figma('13:1894'),
};

export const LongText: Story = {
  args: { variant: 'card', amount: 1234567890, name: 'Mosiądz z warsztatu Wielkiej Biblioteki Mentorium' },
  decorators: [
    (Story) => (
      <View style={{ width: 240 }}>
        <Story />
      </View>
    ),
  ],
  parameters: figma('4:23028'),
};

export const EN: Story = {
  args: { variant: 'card', name: 'Brass', eyebrow: 'Resource' },
  decorators: [
    (Story) => (
      <View style={{ width: 240 }}>
        <Story />
      </View>
    ),
  ],
  parameters: figma('4:23028'),
};

export const DarkTheme: Story = { parameters: { ...figma('13:1895'), theme: 'dark' } };
