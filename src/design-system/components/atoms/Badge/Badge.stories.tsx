import type { Meta, StoryObj } from '@storybook/react-native';

import { Badge } from './Badge';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (Badge set 4:22939). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/Badge',
  component: Badge,
  args: {
    label: 'Informacja',
    status: 'info',
  },
  argTypes: {
    status: { control: 'select', options: ['info', 'success', 'warning', 'error', 'offline'] },
    label: { control: 'text' },
  },
  parameters: {
    ...figma('4:22939'),
    docs: {
      description: {
        component:
          'Figma component set "Badge" (4:22939), handoff 4:25149. Passive status marker + short visible label; never an unlabeled dot.',
      },
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

// Handoff story names (4:25149): Info, Success, Warning, Error, Offline
export const Info: Story = { parameters: figma('4:22924') };
export const Success: Story = { args: { status: 'success', label: 'Ukończono' }, parameters: figma('4:22927') };
export const Warning: Story = { args: { status: 'warning', label: 'Uwaga' }, parameters: figma('4:22930') };
export const Error: Story = { args: { status: 'error', label: 'Błąd' }, parameters: figma('4:22933') };
export const Offline: Story = { args: { status: 'offline', label: 'Brak połączenia' }, parameters: figma('4:22936') };

// Content / theme
export const LongText: Story = {
  args: { status: 'warning', label: 'Synchronizacja postępów nauki zostanie wznowiona po połączeniu z internetem' },
  parameters: figma('4:22930'),
};
export const EN: Story = { args: { label: 'Info' }, parameters: figma('4:22924') };
export const DarkTheme: Story = { parameters: { ...figma('4:22924'), theme: 'dark' } };
