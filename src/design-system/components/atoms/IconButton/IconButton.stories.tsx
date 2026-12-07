import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { IconButton } from './IconButton';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (IconButton set 4:22957). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/IconButton',
  component: IconButton,
  args: {
    icon: 'plus',
    accessibilityLabel: 'Dodaj',
    onPress: fn(),
    kind: 'default',
    tone: 'accent',
    size: 'medium',
    disabled: false,
  },
  argTypes: {
    icon: { control: 'select', options: ['plus', 'mic', 'x', 'repeat', 'check', 'star'] },
    kind: { control: 'select', options: ['default', 'primary', 'outline'] },
    tone: { control: 'select', options: ['accent', 'error', 'success'] },
    size: { control: 'select', options: ['medium', 'large'] },
    previewState: { control: 'select', options: [undefined, 'focused'] },
    disabled: { control: 'boolean' },
    accessibilityLabel: { control: 'text' },
    tooltip: { control: 'text' },
  },
  parameters: {
    ...figma('4:22957'),
    docs: {
      description: {
        component:
          'Figma component set "IconButton" (4:22957), glyph controls 13:760, handoff 4:25185. 48 px target; accessibilityLabel is required. Web tooltip uses the browser-native title (defaults to the accessible name).',
      },
    },
  },
} satisfies Meta<typeof IconButton>;

export default meta;

type Story = StoryObj<typeof meta>;

// Handoff story names (4:25185): Default, Focused, Disabled, Tooltip
export const Default: Story = { parameters: figma('4:22951') };
export const Focused: Story = { args: { previewState: 'focused' }, parameters: figma('4:22953') };
export const Disabled: Story = { args: { disabled: true }, parameters: figma('4:22955') };
/** Hover the button in the browser catalog to see the native tooltip. No visual in Figma (browser-drawn). */
export const Tooltip: Story = {
  args: { tooltip: 'Dodaj nową fiszkę' },
  parameters: figma('4:25185'),
};

// Glyph controls (13:760)
export const Plus: Story = { args: { kind: 'primary', icon: 'plus' }, parameters: figma('13:761') };
export const Mic: Story = {
  args: { kind: 'primary', icon: 'mic', size: 'large', accessibilityLabel: 'Mów' },
  parameters: figma('13:765'),
};
export const Close: Story = {
  args: { kind: 'outline', tone: 'error', icon: 'x', accessibilityLabel: 'Zamknij' },
  parameters: figma('13:769'),
};
export const Repeat: Story = {
  args: { kind: 'outline', tone: 'accent', icon: 'repeat', accessibilityLabel: 'Powtórz' },
  parameters: figma('13:773'),
};
export const Check: Story = {
  args: { kind: 'outline', tone: 'success', icon: 'check', accessibilityLabel: 'Zatwierdź' },
  parameters: figma('13:777'),
};
export const Star: Story = {
  args: { kind: 'outline', tone: 'accent', icon: 'star', accessibilityLabel: 'Dodaj do ulubionych' },
  parameters: figma('13:781'),
};

// Content / theme
export const EN: Story = { args: { accessibilityLabel: 'Add' }, parameters: figma('4:22951') };
export const DarkTheme: Story = { parameters: { ...figma('4:22951'), theme: 'dark' } };
