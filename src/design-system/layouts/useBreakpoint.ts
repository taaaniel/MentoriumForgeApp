import { useWindowDimensions } from 'react-native';

import { breakpoints } from '../tokens/primitives';

export type Breakpoint = 'compact' | 'medium' | 'expanded';

export function breakpointForWidth(width: number): Breakpoint {
  if (width >= breakpoints.expanded) return 'expanded';
  if (width >= breakpoints.medium) return 'medium';
  return 'compact';
}

/** compact = phone (bottom bar), medium = tablet (rail), expanded = large tablet / future desktop (sidebar). */
export function useBreakpoint(): Breakpoint {
  const { width } = useWindowDimensions();
  return breakpointForWidth(width);
}
