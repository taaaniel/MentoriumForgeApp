import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { Switch } from './Switch';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (Switch set 4:22921). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/Switch',
  component: Switch,
  args: {
    label: 'Powiadomienia',
    value: false,
    disabled: false,
    fullWidth: false,
    onChange: fn(),
  },
  argTypes: {
    value: { control: 'boolean' },
    disabled: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    label: { control: 'text' },
  },
  parameters: {
    ...figma('4:22921'),
    docs: {
      description: {
        component:
          'Figma component set "Switch" (4:22921), handoff 4:25131. Reversible setting applied immediately. Figma draws a glyph row (○ / ●); a track/thumb visual is pending design approval.',
      },
    },
  },
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma handoff story names: Off, On, Disabled
export const Off: Story = { parameters: figma('4:22912') };
export const On: Story = { args: { value: true }, parameters: figma('4:22915') };
export const Disabled: Story = { args: { disabled: true }, parameters: figma('4:22918') };

export const Interactive: Story = {
  parameters: figma('4:22921'),
  render: function InteractiveSwitch(args) {
    const [value, setValue] = useState(false);
    return (
      <Switch
        {...args}
        value={value}
        onChange={(next) => {
          setValue(next);
          args.onChange?.(next);
        }}
      />
    );
  },
};

export const LongText: Story = {
  args: {
    label: 'Wysyłaj codzienne przypomnienia o nauce i podsumowania postępów w rozwiązywaniu zadań',
  },
  parameters: figma('4:22912'),
};

export const EN: Story = { args: { label: 'Notifications' }, parameters: figma('4:22912') };

export const DarkTheme: Story = { args: { value: true }, parameters: { ...figma('4:22915'), theme: 'dark' } };
