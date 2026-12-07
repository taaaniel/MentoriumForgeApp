import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { NAVIGATION_FIXTURE, NAVIGATION_LONG_FIXTURE } from '../BottomNavigation/fixtures';
import { NavigationRail } from './NavigationRail';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Organisms/NavigationRail',
  component: NavigationRail,
  decorators: [
    (Story) => (
      <View style={{ height: 640, flexDirection: 'row' }}>
        <Story />
      </View>
    ),
  ],
  args: {
    destinations: NAVIGATION_FIXTURE,
    selectedKey: 'index',
    onSelect: () => {},
    accessibilityLabel: 'Nawigacja główna',
  },
  parameters: {
    ...figma('4:23203'),
    docs: {
      description: {
        component:
          'Figma "Navigation / Tablet" (Zwinięte) 4:23203, handoff NavigationRail 4:25545 (stories Default, Selected, LongText). Labels shown under glyphs — pending design confirmation. Brand mark is an app-supplied header slot.',
      },
    },
  },
} satisfies Meta<typeof NavigationRail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selectedKey: 'agents' } };
export const LongText: Story = { args: { destinations: NAVIGATION_LONG_FIXTURE, selectedKey: 'learn' } };
export const WithHeaderSlot: Story = { args: { header: <Text accessibilityRole="header">Mento</Text> } };
export const Dark: Story = { parameters: { theme: 'dark' } };

function InteractiveDemo() {
  const [selected, setSelected] = useState('index');
  return <NavigationRail destinations={NAVIGATION_FIXTURE} selectedKey={selected} onSelect={setSelected} />;
}
export const Interactive: Story = { render: () => <InteractiveDemo /> };
