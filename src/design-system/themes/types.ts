import type {
  borderWidth,
  breakpoints,
  elevation,
  opacity,
  radius,
  sizes,
  spacing,
  TypeStyle,
  TypeStyleName,
} from '../tokens/primitives';

export type ColorSchemeName = 'light' | 'dark';

/**
 * Semantic color roles. Names mirror the Figma variable collection
 * (`--mf-color-<group>-<role>`), e.g. color/text/primary → text.primary.
 */
export interface SemanticColors {
  readonly background: { readonly default: string };
  readonly surface: {
    readonly default: string;
    readonly elevated: string;
    readonly soft: string;
  };
  readonly text: {
    readonly primary: string;
    readonly secondary: string;
    readonly onAction: string;
    readonly onTeal: string;
    /** Label colour on solid status fills (success / error buttons). */
    readonly onStatus: string;
  };
  readonly border: { readonly subtle: string };
  readonly action: {
    readonly primary: string;
    readonly accent: string;
    readonly hover: string;
    readonly brass: string;
  };
  readonly navigation: { readonly base: string };
  readonly status: {
    readonly success: string;
    readonly warning: string;
    readonly error: string;
    readonly info: string;
  };
  readonly feedback: { readonly focus: string };
  readonly resource: { readonly crystal: string };
  readonly effect: { readonly highlight: string };
}

/** Vertical gradient described as ordered colour stops (offset 0..1). */
export interface GradientToken {
  readonly stops: readonly { readonly offset: number; readonly color: string }[];
}

export interface ButtonKindTokens {
  readonly background: string | GradientToken;
  readonly label: string;
  readonly icon: string;
  readonly borderColor: string;
  readonly borderWidth: number;
  /** Inner highlight (inset shadow) — Figma primary button only. */
  readonly innerShadow: string | null;
}

export interface ButtonTokens {
  readonly radius: number;
  readonly minHeight: number;
  readonly gap: number;
  readonly paddingHorizontal: number;
  readonly paddingVertical: number;
  readonly paddingLarge: number;
  readonly iconSize: number;
  readonly focusRingColor: string;
  readonly focusRingWidth: number;
  readonly kinds: {
    readonly primary: ButtonKindTokens;
    readonly primaryHover: ButtonKindTokens;
    readonly primaryPressed: ButtonKindTokens;
    readonly secondary: ButtonKindTokens;
    readonly outline: ButtonKindTokens;
    readonly ghost: ButtonKindTokens;
    readonly destructive: ButtonKindTokens;
    readonly success: ButtonKindTokens;
    readonly disabled: ButtonKindTokens;
  };
}

export interface CardTokens {
  readonly radius: number;
  readonly fill: string;
  readonly border: string;
  readonly padding: number;
}

export interface ComponentTokens {
  readonly button: ButtonTokens;
  readonly card: CardTokens;
}

/**
 * Slots for future visual themes (civilizations, wallpapers, mascots).
 * Components read these slots; swapping a theme never touches component code
 * or learning/business data.
 */
export interface ThemeAssets {
  readonly mascot: string | null;
  readonly wallpaper: string | null;
  readonly civilization: string | null;
}

export interface Theme {
  readonly id: string;
  readonly scheme: ColorSchemeName;
  readonly colors: SemanticColors;
  readonly typography: Readonly<Record<TypeStyleName, TypeStyle>>;
  readonly spacing: typeof spacing;
  readonly radius: typeof radius;
  readonly sizes: typeof sizes;
  readonly borderWidth: typeof borderWidth;
  readonly elevation: typeof elevation;
  readonly opacity: typeof opacity;
  readonly breakpoints: typeof breakpoints;
  readonly components: ComponentTokens;
  readonly assets: ThemeAssets;
}
