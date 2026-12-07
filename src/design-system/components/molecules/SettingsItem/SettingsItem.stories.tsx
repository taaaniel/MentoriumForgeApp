import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { Switch } from '../../atoms/Switch';
import { SettingsItem } from './SettingsItem';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (SettingsItem 4:23016). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Molecules/SettingsItem',
  component: SettingsItem,
  args: {
    eyebrow: 'Ustawienia',
    title: 'Dostawcy AI i modele',
    description: 'Lokalne i chmurowe źródła',
    selected: false,
    disabled: false,
    readOnly: false,
    showChevron: false,
    onPress: fn(),
  },
  argTypes: {
    eyebrow: { control: 'text' },
    title: { control: 'text' },
    description: { control: 'text' },
    selected: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    showChevron: { control: 'boolean' },
  },
  parameters: {
    ...figma('4:23016'),
    docs: {
      description: {
        component:
          'Figma component "SettingsItem" (4:23016), handoff 4:25419. Category + setting label + current value. The component draws no chevron (showChevron=false reproduces it); navigation rows on the Settings screen (4:23840) use one. Selected / Disabled / ReadOnly have no Figma variant (provisional visuals).',
      },
    },
  },
} satisfies Meta<typeof SettingsItem>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma handoff story names: Default, Selected, Disabled, ReadOnly
export const Default: Story = { parameters: figma('4:23016') };

/** PROVISIONAL visual: no Figma "Selected" variant (surface.soft). */
export const Selected: Story = { args: { selected: true }, parameters: figma('4:23016') };

/** PROVISIONAL visual: no Figma "Disabled" variant (texts text.secondary). */
export const Disabled: Story = { args: { disabled: true }, parameters: figma('4:23016') };

/** Visual equals Default (no Figma variant); not pressable, grouped "title, value". */
export const ReadOnly: Story = {
  args: { eyebrow: 'Konto', title: 'Wersja aplikacji', description: '1.0.0 (build 42)', readOnly: true },
  parameters: figma('4:23016'),
};

export const LongText: Story = {
  args: {
    eyebrow: 'Prywatność i bezpieczeństwo danych',
    title: 'Automatyczne tworzenie kopii zapasowych postępów nauki',
    description: 'Codziennie o 02:00, tylko przez Wi‑Fi, z zachowaniem ostatnich trzydziestu kopii',
  },
  parameters: figma('4:23016'),
};

/** Settings screen usage (4:23840, row 13:2687): navigation row with chevron. */
export const WithChevron: Story = {
  args: { eyebrow: undefined, description: undefined, showChevron: true },
  parameters: figma('13:2687'),
};

/** Trailing control (Switch atom); the switch is the only focusable element. Local state. */
export const WithSwitch: Story = {
  args: { eyebrow: undefined, title: 'Powiadomienia', description: 'Przypomnienia o powtórkach', onPress: undefined },
  parameters: figma('4:23016'),
  render: function SettingsItemWithSwitch(args) {
    const [on, setOn] = useState(true);
    return (
      <SettingsItem
        {...args}
        control={<Switch accessibilityLabel={args.title} value={on} onChange={setOn} />}
      />
    );
  },
};

export const EN: Story = {
  args: { eyebrow: 'Settings', title: 'AI providers and models', description: 'Local and cloud sources' },
  parameters: figma('4:23016'),
};

export const DarkTheme: Story = { parameters: { ...figma('4:23016'), theme: 'dark' } };
