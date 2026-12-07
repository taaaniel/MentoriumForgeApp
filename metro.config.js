// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const { withStorybook } = require('@storybook/react-native/metro/withStorybook');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Drizzle migrations import generated `.sql` files (inlined by babel-plugin-inline-import).
config.resolver.sourceExts.push('sql');

// On-device Storybook is included only when EXPO_PUBLIC_STORYBOOK_ENABLED=true
// (npm run storybook:native). Otherwise Metro strips it from the app bundle.
module.exports = withStorybook(config, {
  enabled: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true',
  configPath: './.rnstorybook',
});
