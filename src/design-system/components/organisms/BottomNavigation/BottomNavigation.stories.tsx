import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { BottomNavigation } from './BottomNavigation';
import { NAVIGATION_FIXTURE, NAVIGATION_LONG_FIXTURE } from './fixtures';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Organisms/BottomNavigation',
  component: BottomNavigation,
  decorators: [
    (Story) => (
      <View style={{ width: '100%', maxWidth: 430 }}>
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
    ...figma('4:23092'),
    docs: {
      description: {
        component:
          'Figma "Navigation / Mobile" 4:23092 (Dashboard 4:23314 / dark 4:23909), handoff MobileNavigation 4:25527. "Miasto" omitted (out of MVP). Glyphs home/robot/layers/menu render once registered; until then tabs are label-only.',
      },
    },
  },
} satisfies Meta<typeof BottomNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selectedKey: 'learn' } };
export const LongText: Story = { args: { destinations: NAVIGATION_LONG_FIXTURE, selectedKey: 'agents' } };
export const WithSafeArea: Story = { args: { insets: { bottom: 34 } } };
export const Dark: Story = { parameters: { theme: 'dark', ...figma('4:23909') } };

function InteractiveDemo() {
  const [selected, setSelected] = useState('index');
  return <BottomNavigation destinations={NAVIGATION_FIXTURE} selectedKey={selected} onSelect={setSelected} />;
}
export const Interactive: Story = { render: () => <InteractiveDemo /> };
