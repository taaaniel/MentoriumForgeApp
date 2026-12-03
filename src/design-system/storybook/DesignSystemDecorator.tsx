import { type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useDesignSystemFonts } from '../fonts';
import { ThemeProvider, useTheme } from '../themes';
import type { ColorSchemeName } from '../themes';

export interface DesignSystemFrameProps {
  readonly scheme: ColorSchemeName;
  readonly children: ReactNode;
}

function Canvas({ children }: { readonly children: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.canvas,
        { backgroundColor: theme.colors.background.default, padding: theme.spacing[16] },
      ]}
    >
      {children}
    </View>
  );
}

/**
 * Shared by native (.rnstorybook) and browser (.storybook) previews:
 * loads design-system fonts, applies the requested theme and a themed canvas.
 * Offline and deterministic — no network, AI or storage access.
 */
export function DesignSystemFrame({ scheme, children }: DesignSystemFrameProps) {
  const [fontsLoaded, fontError] = useDesignSystemFonts();
  if (!fontsLoaded && !fontError) {
    return <ActivityIndicator accessibilityLabel="Loading fonts" />;
  }
  return (
    <SafeAreaProvider>
      <ThemeProvider preference={scheme}>
        <Canvas>{children}</Canvas>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/** Resolve scheme: story parameter `theme` wins over toolbar global `theme`. */
export function resolveScheme(parameterTheme: unknown, globalTheme: unknown): ColorSchemeName {
  const value = parameterTheme ?? globalTheme;
  return value === 'dark' ? 'dark' : 'light';
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    alignItems: 'flex-start',
  },
});
