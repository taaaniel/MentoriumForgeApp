import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { Button } from './Button';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (Button set 4:22845). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/Button',
  component: Button,
  args: {
    label: 'Kontynuuj',
    onPress: fn(),
    kind: 'primary',
    size: 'medium',
    showArrow: true,
    disabled: false,
    loading: false,
    offline: false,
    status: 'default',
    fullWidth: false,
  },
  argTypes: {
    kind: { control: 'select', options: ['primary', 'secondary', 'outline', 'ghost', 'destructive'] },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    status: { control: 'select', options: ['default', 'success'] },
    previewState: { control: 'select', options: [undefined, 'hover', 'pressed', 'focused'] },
    showArrow: { control: 'boolean' },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    offline: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    label: { control: 'text' },
  },
  parameters: {
    ...figma('4:22845'),
    docs: {
      description: {
        component:
          'Figma component set "Button" (4:22845), handoff 4:25059. 48 px minimum target; loading keeps the label and blocks duplicate presses. Icon-only actions use the separate IconButton component (4:22949).',
      },
    },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

// Kinds
export const Primary: Story = { parameters: figma('4:22803') };
export const Secondary: Story = { args: { kind: 'secondary' }, parameters: figma('4:22806') };
export const Outline: Story = { args: { kind: 'outline' }, parameters: figma('4:22809') };
export const Ghost: Story = { args: { kind: 'ghost' }, parameters: figma('4:22812') };
export const Destructive: Story = {
  args: { kind: 'destructive', label: 'Usuń lekcję' },
  parameters: figma('4:22815'),
};

// Sizes
export const Small: Story = { args: { size: 'small' }, parameters: figma('4:22839') };
export const Medium: Story = { args: { size: 'medium' }, parameters: figma('4:22803') };
export const Large: Story = { args: { size: 'large' }, parameters: figma('4:22842') };

// States
export const Hover: Story = { args: { previewState: 'hover' }, parameters: figma('4:22818') };
export const Pressed: Story = { args: { previewState: 'pressed' }, parameters: figma('4:22821') };
export const Focused: Story = { args: { previewState: 'focused' }, parameters: figma('4:22824') };
export const Disabled: Story = { args: { disabled: true }, parameters: figma('4:22827') };
export const Loading: Story = { args: { loading: true }, parameters: figma('4:22830') };
export const Offline: Story = { args: { offline: true }, parameters: figma('4:22833') };
export const Success: Story = { args: { status: 'success' }, parameters: figma('4:22836') };

// Content
export const WithIcon: Story = { args: { showArrow: true }, parameters: figma('4:22803') };
export const WithoutIcon: Story = { args: { showArrow: false }, parameters: figma('4:22803') };
export const LongText: Story = {
  args: {
    label: 'Kontynuuj naukę i przejdź do następnego rozdziału tej długiej lekcji',
  },
  parameters: figma('4:22803'),
};
export const EN: Story = { args: { label: 'Continue' }, parameters: figma('4:22803') };

// Theme
export const DarkTheme: Story = { parameters: { ...figma('4:22803'), theme: 'dark' } };

// Viewports
export const Mobile: Story = {
  args: { fullWidth: true },
  parameters: { ...figma('4:22803'), viewport: { defaultViewport: 'mobile390' } },
};
export const Tablet: Story = {
  args: { fullWidth: true },
  parameters: { ...figma('4:22803'), viewport: { defaultViewport: 'tablet' } },
};
export const Desktop: Story = {
  args: { fullWidth: true },
  parameters: { ...figma('4:22803'), viewport: { defaultViewport: 'desktop' } },
};
