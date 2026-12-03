import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, useTheme } from '@/design-system';

const storybookEnabled = process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true';

/**
 * Temporary entry screen. Product screens are implemented from approved Figma
 * frames (see design/design-manifest.json) — this is only a design-system smoke check.
 */
export default function HomeScreen() {
  const theme = useTheme();
  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.background.default }]}>
      <View style={[styles.content, { gap: theme.spacing[16], padding: theme.spacing[24] }]}>
        <Text style={[theme.typography.h1, { color: theme.colors.text.primary }]}>Mentorium Forge</Text>
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.text.secondary }]}>
          Design system foundation
        </Text>
        {storybookEnabled ? (
          <Link href="/storybook" asChild>
            <Button label="Storybook" />
          </Link>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'flex-start' },
});
