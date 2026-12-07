import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { useTheme } from '../../../themes/ThemeProvider';
import { ListItem, M1Glyph } from './ListItem';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (ListItem 4:23032). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Molecules/ListItem',
  component: ListItem,
  args: {
    eyebrow: 'Kalendarz',
    title: 'English Coach',
    description: 'Dzisiaj, 18:00 · 20 min',
    selected: false,
    disabled: false,
    showChevron: false,
    onPress: fn(),
  },
  argTypes: {
    eyebrow: { control: 'text' },
    title: { control: 'text' },
    description: { control: 'text' },
    selected: { control: 'boolean' },
    disabled: { control: 'boolean' },
    showChevron: { control: 'boolean' },
  },
  parameters: {
    ...figma('4:23032'),
    docs: {
      description: {
        component:
          'Figma component "ListItem" (4:23032), handoff 4:25491. Eyebrow · title · description on a card; the whole row is one button. Selected and Disabled have no Figma variant (provisional visuals).',
      },
    },
  },
} satisfies Meta<typeof ListItem>;

export default meta;

type Story = StoryObj<typeof meta>;

// Figma handoff story names: Default, Selected, Disabled, LongText
export const Default: Story = { parameters: figma('4:23032') };

/** PROVISIONAL visual: no Figma "Selected" variant (surface.soft, like Checkbox Selected 4:22891). */
export const Selected: Story = { args: { selected: true }, parameters: figma('4:23032') };

/** PROVISIONAL visual: no Figma "Disabled" variant (texts text.secondary). */
export const Disabled: Story = { args: { disabled: true }, parameters: figma('4:23032') };

export const LongText: Story = {
  args: {
    eyebrow: 'Powtórka fiszek z poprzedniego tygodnia',
    title: 'Konwersacje biznesowe w języku angielskim dla zaawansowanych',
    description: 'Jutro, 07:30 · 45 min · przypomnienie 15 minut wcześniej, także w weekendy',
  },
  parameters: figma('4:23032'),
};

/** Optional slots from screen usage (Settings 4:23840 row 13:2707): leading glyph + chevron. */
export const WithIconAndChevron: Story = {
  args: { eyebrow: undefined, title: 'Eksport danych', description: '(Markdown, Anki, CSV)', showChevron: true },
  parameters: figma('13:2707'),
  render: function ListItemWithIcon(args) {
    const theme = useTheme();
    return <ListItem {...args} leading={<M1Glyph name="share" color={theme.colors.action.accent} />} />;
  },
};

/** Not pressable: no onPress, rendered as a static grouped element (no button role). */
export const Static: Story = { args: { onPress: undefined }, parameters: figma('4:23032') };

export const EN: Story = {
  args: { eyebrow: 'Calendar', title: 'English Coach', description: 'Today, 6:00 PM · 20 min' },
  parameters: figma('4:23032'),
};

export const DarkTheme: Story = { parameters: { ...figma('4:23032'), theme: 'dark' } };
