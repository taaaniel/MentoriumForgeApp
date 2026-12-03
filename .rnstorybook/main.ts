import type { StorybookConfig } from '@storybook/react-native';

/** Native on-device Storybook. Stories are shared with the browser catalog (.storybook). */
const main: StorybookConfig = {
  stories: ['../src/**/*.stories.?(ts|tsx)'],
  addons: [
    '@storybook/addon-ondevice-controls',
    '@storybook/addon-ondevice-actions',
    '@storybook/addon-ondevice-backgrounds',
  ],
};

export default main;
