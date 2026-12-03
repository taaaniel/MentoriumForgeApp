import { createComponentTokens } from '../tokens/components';
import {
  borderWidth,
  breakpoints,
  elevation,
  opacity,
  radius,
  sizes,
  spacing,
  typeScale,
} from '../tokens/primitives';
import type { ColorSchemeName, SemanticColors, Theme, ThemeAssets } from './types';

export interface ThemeInput {
  readonly id: string;
  readonly scheme: ColorSchemeName;
  readonly colors: SemanticColors;
  readonly assets?: Partial<ThemeAssets>;
}

/** Builds a complete theme from semantic colours. Future civilization themes use this too. */
export function createTheme({ id, scheme, colors, assets }: ThemeInput): Theme {
  return {
    id,
    scheme,
    colors,
    typography: typeScale,
    spacing,
    radius,
    sizes,
    borderWidth,
    elevation,
    opacity,
    breakpoints,
    components: createComponentTokens(colors),
    assets: { mascot: null, wallpaper: null, civilization: null, ...assets },
  };
}
