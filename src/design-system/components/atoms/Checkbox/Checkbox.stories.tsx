import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { Checkbox } from './Checkbox';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (Checkbox set 4:22897). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/Checkbox',
  component: Checkbox,
  args: {
    label: 'Zapamiętaj postęp nauki',
    checked: false,
    disabled: false,
    fullWidth: false,
    onChange: fn(),
  },
  argTypes: {
    checked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    label: { control: 'text' },
  },
  parameters: {
    ...figma('4:22897'),
    docs: {
      description: {
        component:
          'Figma component set "Checkbox" (4:22897), handoff 4:25095. Multi-select; the whole 48 px row toggles. Indicator is the Figma text glyph ☐ / ☑.',
      },
    },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma handoff story names: Default, Selected, Disabled
export const Default: Story = { parameters: figma('4:22888') };
export const Selected: Story = { args: { checked: true }, parameters: figma('4:22891') };
export const Disabled: Story = { args: { disabled: true }, parameters: figma('4:22894') };

/** Not a Figma variant: glyph keeps the value, colours follow Disabled (4:22894). */
export const DisabledSelected: Story = { args: { disabled: true, checked: true }, parameters: figma('4:22894') };

export const Interactive: Story = {
  parameters: figma('4:22897'),
  render: function InteractiveCheckbox(args) {
    const [checked, setChecked] = useState(false);
    return (
      <Checkbox
        {...args}
        checked={checked}
        onChange={(next) => {
          setChecked(next);
          args.onChange?.(next);
        }}
      />
    );
  },
};

export const LongText: Story = {
  args: {
    label: 'Przypominaj mi codziennie o powtórce fiszek z poprzedniego tygodnia, także w weekendy i święta',
  },
  parameters: figma('4:22888'),
};

export const EN: Story = { args: { label: 'Remember learning progress' }, parameters: figma('4:22888') };

export const DarkTheme: Story = { args: { checked: true }, parameters: { ...figma('4:22891'), theme: 'dark' } };
