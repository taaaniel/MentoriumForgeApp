import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { ErrorMessage } from './ErrorMessage';

const FIGMA_FILE = 'https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt';

/** Story parameters linking to the approved Figma node (ErrorMessage 4:23024). */
const figma = (nodeId: string) => ({
  design: { type: 'figma', url: `${FIGMA_FILE}?node-id=${nodeId.replace(':', '-')}` },
  figmaNodeId: nodeId,
});

const meta = {
  title: 'Molecules/ErrorMessage',
  component: ErrorMessage,
  // Figma draws the component at 240 px wide (4:23024).
  decorators: [
    (Story) => (
      <View style={{ width: 240 }}>
        <Story />
      </View>
    ),
  ],
  args: {
    eyebrow: 'Offline',
    title: 'Brak połączenia',
    description: 'Sprawdź sieć lub użyj modelu lokalnego.',
    blocking: false,
  },
  argTypes: {
    eyebrow: { control: 'text' },
    title: { control: 'text' },
    description: { control: 'text' },
    blocking: { control: 'boolean' },
  },
  parameters: {
    ...figma('4:23024'),
    docs: {
      description: {
        component:
          'Figma component "ErrorMessage" (4:23024), handoff 4:25455. Issue label + recovery instruction; status conveyed by text. Polite live region, assertive alert when blocking. Optional recovery action via the Button atom (placement pending design).',
      },
    },
  },
} satisfies Meta<typeof ErrorMessage>;

export default meta;

type Story = StoryObj<typeof meta>;

// Handoff story names (4:25455): Offline, Validation, Permission, Retry
export const Offline: Story = {};
export const Validation: Story = {
  args: {
    eyebrow: 'Formularz',
    title: 'Uzupełnij nazwę celu',
    description: 'Nazwa celu musi mieć co najmniej 3 znaki.',
  },
};
export const Permission: Story = {
  args: {
    eyebrow: 'Mikrofon',
    title: 'Brak dostępu do mikrofonu',
    description: 'Włącz dostęp w ustawieniach systemu, aby ćwiczyć wymowę.',
    blocking: true,
    action: { label: 'Otwórz ustawienia', onPress: fn() },
  },
};
export const Retry: Story = {
  args: {
    eyebrow: 'Synchronizacja',
    title: 'Nie udało się zapisać postępu',
    description: 'Twoje odpowiedzi są bezpieczne na urządzeniu. Spróbuj ponownie.',
    action: { label: 'Spróbuj ponownie', onPress: fn() },
  },
};

// Additional states
export const LongText: Story = {
  args: {
    eyebrow: 'Połączenie z dostawcą modelu językowego',
    title: 'Nie udało się nawiązać połączenia z wybranym dostawcą modelu',
    description:
      'Sprawdź połączenie z internetem, poprawność klucza w ustawieniach integracji albo przełącz się na model lokalny działający bez sieci.',
    action: { label: 'Przełącz na model lokalny', onPress: fn() },
  },
};
export const EN: Story = {
  args: {
    eyebrow: 'Offline',
    title: 'No connection',
    description: 'Check your network or use the local model.',
  },
};
export const DarkTheme: Story = { parameters: { ...figma('4:23024'), theme: 'dark' } };
