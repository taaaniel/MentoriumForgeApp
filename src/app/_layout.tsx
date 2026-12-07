import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppServicesProvider } from '@/app-services';
import { ThemeProvider, useDesignSystemFonts, useTheme } from '@/design-system';
import { AppNavigationFrame, BootError, BootSplash, StoredThemeProvider } from '@/features/shell';
import { useNotificationRouting } from '@/notifications';

SplashScreen.preventAutoHideAsync();

function ThemedStack() {
  const theme = useTheme();
  useNotificationRouting();
  return (
    <>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <AppNavigationFrame>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background.default },
          }}
        />
      </AppNavigationFrame>
    </>
  );
}

/**
 * Root: fonts → safe area → OS theme (boot screens) → services (SQLite boot) →
 * stored theme preference → stack navigator.
 */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useDesignSystemFonts();

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider preference="system">
        <AppServicesProvider
          loading={<BootSplash />}
          renderError={(message, retry) => <BootError message={message} onRetry={retry} />}
        >
          <StoredThemeProvider>
            <ThemedStack />
          </StoredThemeProvider>
        </AppServicesProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
