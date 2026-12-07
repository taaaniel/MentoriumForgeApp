import { Stack, router, type Href } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { Icon, useTheme } from '@/design-system';

const MORE_TAB = '/(tabs)/more' as Href;

/** Screens that can be the first screen of this stack (opened from the More tab or onboarding). */
const ENTRY_SCREENS: ReadonlySet<string> = new Set(['providers/index', 'providers/new', 'memory', 'skills/index', 'profile', 'backup']);

/**
 * Back control for the FIRST screen of this nested stack: the native header has
 * no back button there (the parent Stack's header is hidden). Goes back when
 * there is history, otherwise to the "Więcej" tab (e.g. after a reload or when
 * opened from onboarding).
 */
function SettingsBackButton({ color }: { readonly color: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Wstecz"
      hitSlop={12}
      style={styles.back}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(MORE_TAB))}
    >
      <Icon name="chevron-right" color={color} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { minWidth: 48, minHeight: 48, justifyContent: 'center', transform: [{ scaleX: -1 }] },
});

/** Titles of the native headers (Polish). */
export const settingsTitles = {
  providers: 'Dostawcy AI',
  newProvider: 'Nowy dostawca',
  provider: 'Dostawca AI',
  memory: 'Pamięć',
  skills: 'Skille',
  skill: 'Skill',
  profile: 'Profil i wygląd',
  backup: 'Kopia zapasowa',
} as const;

/**
 * Stack for /settings/*. Uses the native header (back button, safe area) themed
 * from tokens. Figma Preferences 38:3919 draws a custom chevron + H2 title; the
 * native header is a PENDING DESIGN approximation (no back glyph in the registry yet).
 */
export function SettingsStack() {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <Stack
      screenOptions={({ route }) => ({
        headerLeft: ENTRY_SCREENS.has(route.name)
          ? () => <SettingsBackButton color={c.action.accent} />
          : undefined,
        headerShown: true,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: c.background.default },
        headerTintColor: c.action.accent,
        headerTitleStyle: { fontFamily: theme.typography.titleLarge.fontFamily, color: c.text.primary },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: c.background.default },
      })}
    >
      <Stack.Screen name="providers/index" options={{ title: settingsTitles.providers }} />
      <Stack.Screen name="providers/new" options={{ title: settingsTitles.newProvider }} />
      <Stack.Screen name="providers/[id]" options={{ title: settingsTitles.provider }} />
      <Stack.Screen name="memory" options={{ title: settingsTitles.memory }} />
      <Stack.Screen name="skills/index" options={{ title: settingsTitles.skills }} />
      <Stack.Screen name="skills/[id]" options={{ title: settingsTitles.skill }} />
      <Stack.Screen name="profile" options={{ title: settingsTitles.profile }} />
      <Stack.Screen name="backup" options={{ title: settingsTitles.backup }} />
    </Stack>
  );
}
