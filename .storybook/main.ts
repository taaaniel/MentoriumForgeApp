import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/react-native-web-vite';

/**
 * Browser component catalog (React Native Web + Vite).
 * This is a design/QA tool, NOT the production web app.
 */
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  framework: {
    name: '@storybook/react-native-web-vite',
    options: {},
  },
  async viteFinal(viteConfig) {
    const { mergeConfig } = await import('vite');
    const emptyShim = fileURLToPath(new URL('./shims/empty.ts', import.meta.url));
    const turboModuleShim = fileURLToPath(new URL('./shims/native-turbo-module.ts', import.meta.url));
    // Native-only modules that must never reach the browser bundle.
    const shimFor = (source: string, importer: string | undefined): string | null => {
      if (source === './ts-declarations/global' && importer?.includes('expo-modules-core')) {
        return emptyShim;
      }
      if (/NativeSvg\w+Module$/.test(source) && importer?.includes('react-native-svg')) {
        return turboModuleShim;
      }
      return null;
    };
    return mergeConfig(viteConfig, {
      plugins: [
        {
          // expo-modules-core `ts-declarations/global` is type-only; its compiled JS
          // re-imports type names that do not exist at runtime (breaks dev-server ESM).
          name: 'mentorium:expo-ts-declarations-shim',
          enforce: 'pre',
          resolveId(source: string, importer: string | undefined) {
            if (source.endsWith('ts-declarations/global') && importer?.includes('expo-modules-core')) {
              return emptyShim;
            }
            return null;
          },
        },
      ],
      // Dev-server dependency pre-bundling (esbuild) must prefer `.web.*` files the
      // same way the Rollup build does, otherwise expo-modules-core / react-native-svg
      // resolve their native-only modules and fail.
      optimizeDeps: {
        // expo-modules-core ships type-only `ts-declarations/*.js` modules that
        // esbuild pre-bundling rejects, and react-native-svg imports native-only
        // TurboModuleRegistry; let the RNW Vite plugin transform them instead.
        exclude: ['expo-modules-core', 'expo-font', 'expo-asset'],
        // CommonJS dependencies of the excluded packages still need pre-bundling.
        include: ['invariant', 'css-select', 'css-tree'],
        esbuildOptions: {
          // Same shims for esbuild dependency pre-bundling in the dev server.
          plugins: [
            {
              name: 'mentorium:native-shims',
              setup(build: {
                onResolve: (
                  options: { filter: RegExp },
                  callback: (args: { path: string; importer: string }) => { path: string } | undefined,
                ) => void;
              }) {
                build.onResolve({ filter: /ts-declarations\/global$|NativeSvg\w+Module$/ }, (args) => {
                  const path = shimFor(args.path, args.importer);
                  return path ? { path } : undefined;
                });
              },
            },
          ],
          resolveExtensions: [
            '.web.tsx',
            '.web.ts',
            '.web.jsx',
            '.web.mjs',
            '.web.js',
            '.tsx',
            '.ts',
            '.jsx',
            '.mjs',
            '.js',
            '.json',
          ],
        },
      },
      resolve: {
        alias: [
          {
            find: 'node:async_hooks',
            replacement: fileURLToPath(new URL('./shims/async-hooks.ts', import.meta.url)),
          },
          {
            find: '@react-native/assets-registry/registry',
            replacement: fileURLToPath(new URL('./shims/assets-registry.ts', import.meta.url)),
          },
        ],
      },
    });
  },
};

export default config;
