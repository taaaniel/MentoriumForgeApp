import { Tabs } from 'expo-router/js-tabs';

import { AppTabBar, useTabBarPosition } from '@/features/shell';

/**
 * Tab group. expo-router JS <Tabs> with a custom tabBar: BottomNavigation on
 * phones, NavigationRail (tabBarPosition 'left') on tablets (medium+).
 * Screens: index (B: Start, agent A), agents + (learning) (agent B), more (agent C).
 */
export default function TabsLayout() {
  const position = useTabBarPosition();
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{ headerShown: false, tabBarPosition: position }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="agents" />
      <Tabs.Screen name="(learning)" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
