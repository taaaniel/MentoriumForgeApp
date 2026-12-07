import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { Input } from '../../molecules/Input';
import { MemoryItem } from './MemoryItem';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the Figma node (MemoryItem 4:23004, handoff 4:25365). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Organisms/MemoryItem',
  component: MemoryItem,
  args: {
    eyebrow: 'Propozycja AI',
    title: 'Preferencje językowe',
    description: 'Zapisuj poprawki z krótkim przykładem.',
  },
  argTypes: {
    eyebrow: { control: 'text' },
    title: { control: 'text' },
    description: { control: 'text' },
  },
  parameters: {
    ...figma('4:23004'),
    docs: {
      description: {
        component:
          'Figma component "MemoryItem" (4:23004), handoff 4:25365. Eyebrow (origin/state) · title · description. Badges, action buttons and the inline editor slot follow the handoff rules but are not drawn in Figma: placement PENDING DESIGN APPROVAL.',
      },
    },
  },
} satisfies Meta<typeof MemoryItem>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Figma default content (4:23004). */
export const Default: Story = { parameters: figma('4:23004') };

// Handoff story names: Proposed, Approved, Pinned, Locked, Conflict
export const Proposed: Story = {
  args: {
    eyebrow: 'Propozycja AI · English Coach',
    title: 'Błąd',
    description: 'Myli „since” i „for” przy czasie Present Perfect.',
    badges: [{ label: 'Do zatwierdzenia', status: 'warning' }],
    actions: [
      { key: 'approve', label: 'Zatwierdź', kind: 'primary', onPress: fn() },
      { key: 'reject', label: 'Odrzuć', kind: 'outline', onPress: fn() },
    ],
  },
  parameters: figma('4:23004'),
};

export const Approved: Story = {
  args: {
    eyebrow: 'Dodane przez AI · globalne',
    title: 'Preferencja',
    description: 'Woli krótkie odpowiedzi z jednym przykładem.',
    badges: [{ label: 'Aktywne', status: 'success' }, { label: 'Ważność 3/5' }],
    actions: [
      { key: 'pin', label: 'Przypnij', onPress: fn() },
      { key: 'lock', label: 'Zablokuj', onPress: fn() },
      { key: 'edit', label: 'Edytuj', onPress: fn() },
      { key: 'delete', label: 'Usuń', kind: 'destructive', onPress: fn() },
    ],
  },
  parameters: figma('4:23004'),
};

export const Pinned: Story = {
  args: {
    ...Approved.args,
    eyebrow: 'Dodane przez Ciebie · globalne',
    badges: [{ label: 'Aktywne', status: 'success' }, { label: 'Przypięte' }],
    actions: [{ key: 'pin', label: 'Odepnij', onPress: fn() }],
  },
  parameters: figma('4:23004'),
};

export const Locked: Story = {
  args: {
    ...Approved.args,
    badges: [{ label: 'Aktywne', status: 'success' }, { label: 'Zablokowane — AI nie zmieni' }],
    actions: [{ key: 'lock', label: 'Odblokuj', onPress: fn() }],
  },
  parameters: figma('4:23004'),
};

export const Conflict: Story = {
  args: {
    eyebrow: 'Propozycja AI · English Coach',
    title: 'Preferencja',
    description: 'Woli długie, szczegółowe wyjaśnienia.',
    badges: [
      { label: 'Do zatwierdzenia', status: 'warning' },
      { label: 'Sprzeczne z przypiętym wspomnieniem', status: 'error' },
    ],
    actions: [
      { key: 'approve', label: 'Zatwierdź', kind: 'primary', onPress: fn() },
      { key: 'reject', label: 'Odrzuć', kind: 'outline', onPress: fn() },
    ],
  },
  parameters: figma('4:23004'),
};

export const Editing: Story = {
  args: { ...Approved.args },
  parameters: figma('4:23004'),
  render: function MemoryItemEditing(args) {
    return (
      <MemoryItem
        {...args}
        editor={<Input label="Treść" value="Woli krótkie odpowiedzi z jednym przykładem." multiline />}
      />
    );
  },
};

export const LongText: Story = {
  args: {
    eyebrow: 'Propozycja AI · Przygotowanie do rozmowy rekrutacyjnej (Frontend)',
    title: 'Luka w wiedzy',
    description:
      'Nie rozróżnia useMemo i useCallback oraz nie potrafi wyjaśnić, kiedy memoizacja faktycznie zmniejsza liczbę renderów w dużych listach komponentów.',
    badges: [{ label: 'Do zatwierdzenia', status: 'warning' }, { label: 'Ważność 5/5' }],
    actions: Proposed.args?.actions,
  },
  parameters: figma('4:23004'),
};

export const EN: Story = {
  args: { eyebrow: 'AI proposal', title: 'Language preferences', description: 'Save corrections with a short example.' },
  parameters: figma('4:23004'),
};

export const DarkTheme: Story = { args: { ...Proposed.args }, parameters: { ...figma('4:23004'), theme: 'dark' } };
