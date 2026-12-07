import type { NavigationDestination } from './BottomNavigation.types';

/** Deterministic destinations for stories/tests (Figma 4:23092 minus "Miasto"). */
export const NAVIGATION_FIXTURE: readonly NavigationDestination[] = [
  { key: 'index', label: 'Start', icon: 'home', testID: 'nav-index' },
  { key: 'agents', label: 'Agenci', icon: 'robot', testID: 'nav-agents' },
  { key: 'learn', label: 'Nauka', icon: 'layers', testID: 'nav-learn' },
  { key: 'more', label: 'Więcej', icon: 'menu', testID: 'nav-more' },
];

export const NAVIGATION_LONG_FIXTURE: readonly NavigationDestination[] = [
  { key: 'index', label: 'Pulpit nauki', icon: 'home' },
  { key: 'agents', label: 'Agenci i rozmowy', icon: 'robot' },
  { key: 'learn', label: 'Historia i powtórki', icon: 'layers' },
  { key: 'more', label: 'Ustawienia i więcej', icon: 'menu' },
];
