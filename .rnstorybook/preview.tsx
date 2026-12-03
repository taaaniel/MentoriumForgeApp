import type { Preview } from '@storybook/react-native';

import { DesignSystemFrame, resolveScheme } from '../src/design-system/storybook/DesignSystemDecorator';

const preview: Preview = {
  decorators: [
    (Story, context) => (
      <DesignSystemFrame scheme={resolveScheme(context.parameters.theme, context.globals.theme)}>
        <Story />
      </DesignSystemFrame>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
  },
};

export default preview;
