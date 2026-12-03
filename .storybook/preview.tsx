import type { Preview } from '@storybook/react-native-web-vite';

import { DesignSystemFrame, resolveScheme } from '../src/design-system/storybook/DesignSystemDecorator';

/** Viewports taken from Figma frames (pages 10–12) plus a tablet portrait preset. */
const viewports = {
  mobile360: { name: 'Mobile 360 (Figma 4:23986)', styles: { width: '360px', height: '800px' }, type: 'mobile' },
  mobile390: { name: 'Mobile 390 (Figma 4:23314)', styles: { width: '390px', height: '844px' }, type: 'mobile' },
  mobile430: { name: 'Mobile 430 (Figma 4:24139)', styles: { width: '430px', height: '932px' }, type: 'mobile' },
  tablet: { name: 'Tablet 834', styles: { width: '834px', height: '1194px' }, type: 'tablet' },
  desktop: { name: 'Desktop 1440', styles: { width: '1440px', height: '900px' }, type: 'desktop' },
} as const;

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Jasny / Light' },
          { value: 'dark', title: 'Nocny / Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, context) => (
      <DesignSystemFrame scheme={resolveScheme(context.parameters.theme, context.globals.theme)}>
        <Story />
      </DesignSystemFrame>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    viewport: { options: viewports },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
  },
  tags: ['autodocs'],
};

export default preview;
