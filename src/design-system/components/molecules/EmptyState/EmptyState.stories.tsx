import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { EmptyState } from './EmptyState';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (EmptyState 4:23020). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Molecules/EmptyState',
  component: EmptyState,
  // Figma draws the component at 240 px wide (4:23020).
  decorators: [
    (Story) => (
      <View style={{ width: 240 }}>
        <Story />
      </View>
    ),
  ],
  args: {
    eyebrow: 'Stan początkowy',
    title: 'Zacznij od jednego celu',
    description: 'Mento pomoże Ci wybrać następny krok.',
  },
  argTypes: {
    eyebrow: { control: 'text' },
    title: { control: 'text' },
    description: { control: 'text' },
  },
  parameters: {
    ...figma('4:23020'),
    docs: {
      description: {
        component:
          'Figma component "EmptyState" (4:23020), handoff 4:25437. Eyebrow · title · description; optional single next step via the Button atom (placement pending design). No illustration in Figma.',
      },
    },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

// Handoff story names (4:25437): Initial, NoResults, Offline
export const Initial: Story = {};
export const NoResults: Story = {
  args: {
    eyebrow: 'Wyszukiwanie',
    title: 'Brak wyników',
    description: 'Spróbuj innej frazy lub wyczyść filtry.',
  },
};
export const Offline: Story = {
  args: {
    eyebrow: 'Offline',
    title: 'Treści pojawią się po połączeniu',
    description: 'Fiszki zapisane na urządzeniu są nadal dostępne.',
  },
};

// Additional states
export const WithAction: Story = {
  args: { action: { label: 'Wybierz cel', onPress: fn() } },
};
export const LongText: Story = {
  args: {
    eyebrow: 'Stan początkowy planu nauki na najbliższy tydzień',
    title: 'Zacznij od jednego, konkretnego i mierzalnego celu nauki języka angielskiego',
    description:
      'Mento pomoże Ci wybrać następny krok, zaproponuje harmonogram powtórek i przypomni o sesji, gdy nadejdzie odpowiednia pora.',
    action: { label: 'Wybierz pierwszy cel nauki', onPress: fn() },
  },
};
export const EN: Story = {
  args: {
    eyebrow: 'Getting started',
    title: 'Start with one goal',
    description: 'Mento will help you choose the next step.',
  },
};
export const DarkTheme: Story = { parameters: { ...figma('4:23020'), theme: 'dark' } };
