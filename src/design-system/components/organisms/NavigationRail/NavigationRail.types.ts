import type { ReactNode } from 'react';

import type {
  NavigationDestination,
  NavigationInsets,
  NavigationItemAppearanceInput,
} from '../BottomNavigation/BottomNavigation.types';

export type { NavigationDestination, NavigationInsets, NavigationItemAppearanceInput };

export interface NavigationRailProps {
  readonly destinations: readonly NavigationDestination[];
  readonly selectedKey: string;
  readonly onSelect: (key: string) => void;
  readonly onLongPress?: (key: string) => void;
  /**
   * Brand slot above the destinations (Figma "Brand lockup" 38:343 — the Mento
   * illustrated mark). Supplied by the app so the organism ships no raster assets.
   */
  readonly header?: ReactNode;
  /** Safe-area insets; `top`, `bottom` and `left` pad the rail. */
  readonly insets?: NavigationInsets;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}
