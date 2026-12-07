import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Flashcard } from './Flashcard';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Organisms/Flashcard',
  component: Flashcard,
  decorators: [
    (Story) => (
      <View style={{ width: 350 }}>
        <Story />
      </View>
    ),
  ],
  args: { deckLabel: 'English · Chunks', prompt: 'come up with', answer: 'wymyślić, zaproponować (pomysł, rozwiązanie)' },
  parameters: figma('4:22992'),
} satisfies Meta<typeof Flashcard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Front: Story = {};
export const Back: Story = { args: { revealed: true, extra: 'We need to come up with a new solution.' }, parameters: figma('4:23742') };
export const Cloze: Story = { args: { deckLabel: 'Gramatyka', prompt: 'She [...] to school every day.', answer: 'She goes to school every day.', revealed: true } };
export const Code: Story = {
  args: {
    kind: 'code',
    codeLanguage: 'typescript',
    deckLabel: 'Programowanie',
    prompt: 'const sum = (a: number, b: number) =>',
    answer: 'const sum = (a: number, b: number) => a + b;',
    revealed: true,
  },
};
export const LongPolishText: Story = {
  args: {
    deckLabel: 'Język polski · Zaawansowane konstrukcje składniowe',
    prompt: 'Zaproponować rozwiązanie, którego nikt wcześniej nie rozważał w tak niestandardowych okolicznościach',
    answer: 'Wymyślić całkowicie nowe, nieszablonowe podejście do problemu, uwzględniając wszystkie ograniczenia organizacyjne.',
    revealed: true,
  },
};
export const DarkTheme: Story = { args: { revealed: true, extra: 'We need to come up with a new solution.' }, parameters: { theme: 'dark' } };
