import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { Input } from './Input';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (Input set 4:22884). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Molecules/Input',
  component: Input,
  args: {
    label: 'Nazwa agenta',
    value: 'English Coach',
    helperText: 'Maks. 40 znaków',
    status: 'default',
    disabled: false,
    readOnly: false,
    loading: false,
    onChangeText: fn(),
  },
  argTypes: {
    status: { control: 'select', options: ['default', 'error', 'success'] },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    loading: { control: 'boolean' },
    label: { control: 'text' },
    value: { control: 'text' },
    helperText: { control: 'text' },
    placeholder: { control: 'text' },
  },
  parameters: {
    ...figma('4:22884'),
    docs: {
      description: {
        component:
          'Figma component set "Input" (4:22884), handoff 4:25077. Persistent label + editable value + helper or error. Read-only and Loading are visually identical to Default in Figma.',
      },
    },
  },
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma handoff story names: Default, Focused, Error, Disabled, ReadOnly, Success, Loading, LongText
export const Default: Story = { parameters: figma('4:22849') };

export const Focused: Story = { args: { previewState: 'focused' }, parameters: figma('4:22854') };

export const Error: Story = {
  args: { value: '', status: 'error', helperText: 'Nazwa jest wymagana.' },
  parameters: figma('4:22859'),
};

export const Disabled: Story = { args: { disabled: true }, parameters: figma('4:22864') };

export const ReadOnly: Story = {
  args: { readOnly: true, helperText: 'Tylko do odczytu.' },
  parameters: figma('4:22869'),
};

export const Success: Story = {
  args: { status: 'success', helperText: 'Nazwa jest dostępna.' },
  parameters: figma('4:22874'),
};

export const Loading: Story = { args: { loading: true }, parameters: figma('4:22879') };

export const LongText: Story = {
  args: {
    label: 'Imię i nazwisko nauczyciela prowadzącego zajęcia z konwersacji w języku angielskim',
    value: 'Konstantynopolitańczykowianeczka Brzęczyszczykiewicz',
    helperText:
      'Wpisz pełne imię i nazwisko, tak jak ma się wyświetlać w kalendarzu sesji i w podsumowaniach postępów nauki.',
  },
  parameters: figma('4:22849'),
};

/** Not a Figma variant: placeholder colour is text.secondary (pending design confirmation). */
export const Placeholder: Story = {
  args: { value: '', placeholder: 'np. English Coach' },
  parameters: figma('4:22849'),
};

/** Local state: type to edit; empty value shows the Error variant (4:22859). */
export const Interactive: Story = {
  parameters: figma('4:22884'),
  render: function InteractiveInput(args) {
    const [value, setValue] = useState('');
    const empty = value.trim() === '';
    return (
      <Input
        {...args}
        value={value}
        status={empty ? 'error' : 'default'}
        helperText={empty ? 'Nazwa jest wymagana.' : 'Maks. 40 znaków'}
        maxLength={40}
        onChangeText={(next) => {
          setValue(next);
          args.onChangeText?.(next);
        }}
      />
    );
  },
};

export const EN: Story = {
  args: { label: 'Agent name', helperText: 'Max. 40 characters' },
  parameters: figma('4:22849'),
};

export const DarkTheme: Story = {
  args: { status: 'error', value: '', helperText: 'Nazwa jest wymagana.' },
  parameters: { ...figma('4:22859'), theme: 'dark' },
};
