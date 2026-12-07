import type { Meta, StoryObj } from '@storybook/react-native';

import { ProgressBar } from './ProgressBar';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (ProgressBar set 4:22948). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/ProgressBar',
  component: ProgressBar,
  args: {
    // Figma Default fill is 72 / 104 px ≈ 69 %.
    value: 69,
    min: 0,
    max: 100,
    accessibilityLabel: 'Postęp lekcji',
  },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100, step: 1 } },
    min: { control: 'number' },
    max: { control: 'number' },
    accessibilityLabel: { control: 'text' },
    accessibilityValueText: { control: 'text' },
  },
  parameters: {
    ...figma('4:22948'),
    docs: {
      description: {
        component:
          'Figma component set "ProgressBar" (4:22948), handoff 4:25167. Track + proportional fill; success fill at 100 %. Indeterminate (handoff story) is pending design approval and not implemented.',
      },
    },
  },
} satisfies Meta<typeof ProgressBar>;

export default meta;

type Story = StoryObj<typeof meta>;

// Handoff story names (4:25167): Default, Complete (Indeterminate omitted — no approved visual)
export const Default: Story = { parameters: figma('4:22942') };
export const Complete: Story = { args: { value: 100 }, parameters: figma('4:22945') };

// Content / theme
export const Empty: Story = { args: { value: 0 }, parameters: figma('4:22942') };
export const WithValueText: Story = {
  args: { value: 3, max: 5, accessibilityValueText: '3 z 5 lekcji' },
  parameters: figma('4:22942'),
};
export const EN: Story = { args: { accessibilityLabel: 'Lesson progress' }, parameters: figma('4:22942') };
export const DarkTheme: Story = { parameters: { ...figma('4:22942'), theme: 'dark' } };
