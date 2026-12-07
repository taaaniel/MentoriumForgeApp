import type { NavigationDestination } from '@/design-system/components/organisms/BottomNavigation';

import { shellStrings } from './strings';

/** Tab route names of src/app/(tabs) in display order (Figma 4:23314 minus "Miasto" — out of MVP). */
export const TAB_ROUTES = ['index', 'agents', '(learning)', 'more'] as const;
export type TabRoute = (typeof TAB_ROUTES)[number];

/**
 * Icons = Figma glyph names (Icon / home 13:489, robot 13:494, layers 13:499,
 * menu 13:509). They render once registered in the icon registry; until then
 * the tabs are label-only.
 */
const TAB_ICONS: Readonly<Record<keyof typeof shellStrings.tabs, string>> = {
  index: 'home',
  agents: 'robot',
  learn: 'layers',
  more: 'menu',
};

export function isTabRoute(name: string): name is TabRoute {
  return (TAB_ROUTES as readonly string[]).includes(name);
}

/** Maps navigator route names to destinations (unknown routes are skipped). */
export function tabDestinations(routeNames: readonly string[]): NavigationDestination[] {
  return routeNames.filter(isTabRoute).map((name) => {
    const destination = name === '(learning)' ? 'learn' : name;
    return {
      key: name,
      label: shellStrings.tabs[destination],
      icon: TAB_ICONS[destination],
      testID: `tab-${destination}`,
    };
  });
}
