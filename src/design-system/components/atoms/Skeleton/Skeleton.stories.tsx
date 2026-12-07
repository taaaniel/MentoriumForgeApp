import type { Meta, StoryObj } from '@storybook/react-native';

import { Skeleton } from './Skeleton';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (Skeleton 4:22969). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/Skeleton',
  component: Skeleton,
  args: {
    label: 'Ładowanie',
    // Static by default so screenshots are deterministic; toggle in controls to preview the pulse.
    animated: false,
    hideFromAccessibility: false,
    fullWidth: false,
  },
  argTypes: {
    animated: { control: 'boolean' },
    hideFromAccessibility: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    label: { control: 'text' },
  },
  parameters: {
    ...figma('4:22969'),
    docs: {
      description: {
        component:
          'Figma "Skeleton" (4:22969), handoff 4:25221. Non-interactive loading placeholder announced as a busy progressbar. The pulse never runs under reduced motion.',
      },
    },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma handoff story names: Loading, ReducedMotion
export const Loading: Story = { parameters: figma('4:22969') };
/** What reduced-motion users see: the same static frame, no pulse. */
export const ReducedMotion: Story = { args: { animated: false }, parameters: figma('4:22969') };

export const LongText: Story = {
  args: { label: 'Ładowanie materiałów do lekcji i synchronizowanie postępów z poprzednich sesji' },
  parameters: figma('4:22969'),
};

export const EN: Story = { args: { label: 'Loading' }, parameters: figma('4:22969') };

export const DarkTheme: Story = { parameters: { ...figma('4:22969'), theme: 'dark' } };
