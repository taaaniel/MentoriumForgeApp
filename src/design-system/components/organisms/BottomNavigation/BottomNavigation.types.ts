/**
 * One top-level destination shared by BottomNavigation (phone) and
 * NavigationRail (tablet). The same list feeds both organisms.
 */
export interface NavigationDestination {
  /** Stable key, e.g. the route name ('index', 'agents'). */
  readonly key: string;
  /** Visible label (also the accessible name unless `accessibilityLabel` is set). */
  readonly label: string;
  /**
   * Icon registry name (e.g. 'home'). Names that are not registered yet render
   * the label only — the destination stays usable while glyphs are pending.
   */
  readonly icon?: string;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export interface NavigationInsets {
  readonly top?: number;
  readonly bottom?: number;
  readonly left?: number;
}

export interface BottomNavigationProps {
  readonly destinations: readonly NavigationDestination[];
  /** Key of the current route (exposed as the selected tab). */
  readonly selectedKey: string;
  readonly onSelect: (key: string) => void;
  readonly onLongPress?: (key: string) => void;
  /** Safe-area insets; `bottom` is added below the bar. */
  readonly insets?: NavigationInsets;
  /** Accessible name of the tab list. */
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export interface NavigationItemAppearanceInput {
  readonly selected: boolean;
  readonly focusVisible: boolean;
}
