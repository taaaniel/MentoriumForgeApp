import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { Chip } from './Chip';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (Chip set 4:22966). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/Chip',
  component: Chip,
  args: {
    label: 'Gramatyka',
    selected: false,
    onPress: fn(),
  },
  argTypes: {
    selected: { control: 'boolean' },
    label: { control: 'text' },
    previewState: { control: 'select', options: [undefined, 'focused'] },
  },
  parameters: {
    ...figma('4:22966'),
    docs: {
      description: {
        component:
          'Figma component set "Chip" (4:22966), handoff 4:25203. Filter chip (not primary navigation). Visual height 38 dp; hit area expanded to 48 dp. Selected state exposed to assistive tech.',
      },
    },
  },
} satisfies Meta<typeof Chip>;

export default meta;

type Story = StoryObj<typeof meta>;

// Handoff story names (4:25203): Default, Selected, LongText
export const Default: Story = { parameters: figma('4:22960') };
export const Selected: Story = { args: { selected: true }, parameters: figma('4:22963') };
export const LongText: Story = {
  args: { label: 'Słownictwo specjalistyczne z zakresu inżynierii mechanicznej i parowej', selected: true },
  parameters: figma('4:22963'),
};

// Extra states / content / theme
/** No Focused variant in Figma: reuses the Button focus ring. Pending design confirmation. */
export const Focused: Story = { args: { previewState: 'focused' }, parameters: figma('4:22960') };
export const EN: Story = { args: { label: 'Grammar' }, parameters: figma('4:22960') };
export const DarkTheme: Story = { args: { selected: true }, parameters: { ...figma('4:22963'), theme: 'dark' } };
