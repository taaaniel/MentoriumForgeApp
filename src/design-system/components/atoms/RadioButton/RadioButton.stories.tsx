import { useState } from 'react';
import { View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { RadioButton } from './RadioButton';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (RadioButton set 4:22909). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Atoms/RadioButton',
  component: RadioButton,
  args: {
    label: 'Poziom podstawowy',
    selected: false,
    disabled: false,
    fullWidth: false,
    onChange: fn(),
  },
  argTypes: {
    selected: { control: 'boolean' },
    disabled: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    label: { control: 'text' },
  },
  parameters: {
    ...figma('4:22909'),
    docs: {
      description: {
        component:
          'Figma component set "RadioButton" (4:22909), handoff 4:25113. Exclusive choice; the whole 48 px row selects. Group semantics (radiogroup + arrow keys) belong to a future RadioGroup molecule.',
      },
    },
  },
} satisfies Meta<typeof RadioButton>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma handoff story names: Default, Selected, Disabled
export const Default: Story = { parameters: figma('4:22900') };
export const Selected: Story = { args: { selected: true }, parameters: figma('4:22903') };
export const Disabled: Story = { args: { disabled: true }, parameters: figma('4:22906') };

const LEVELS = ['Poziom podstawowy', 'Poziom średni', 'Poziom zaawansowany'] as const;

/** Local-state demo of exclusive selection (not a RadioGroup component). */
export const Interactive: Story = {
  parameters: figma('4:22909'),
  render: function InteractiveRadioButtons(args) {
    const [value, setValue] = useState<string>(LEVELS[0]);
    return (
      <View accessibilityRole="radiogroup" accessibilityLabel="Poziom trudności" style={{ gap: 8 }}>
        {LEVELS.map((level) => (
          <RadioButton
            key={level}
            {...args}
            label={level}
            selected={value === level}
            onChange={(selected) => {
              setValue(level);
              args.onChange?.(selected);
            }}
          />
        ))}
      </View>
    );
  },
};

export const LongText: Story = {
  args: {
    label: 'Poziom zaawansowany z dodatkowymi ćwiczeniami wymowy i rozbudowanymi wyjaśnieniami gramatyki',
  },
  parameters: figma('4:22900'),
};

export const EN: Story = { args: { label: 'Beginner level' }, parameters: figma('4:22900') };

export const DarkTheme: Story = { args: { selected: true }, parameters: { ...figma('4:22903'), theme: 'dark' } };
