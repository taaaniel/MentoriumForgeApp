import type { SemanticColors } from '../themes/types';
import { palette as p } from './primitives';

/**
 * Semantic colour roles per mode.
 * Every value below was read from Figma variables (see primitives.ts header),
 * EXCEPT entries listed in `provisionalSemanticTokens`, which have no dark-mode
 * value in Figma yet and must be confirmed by design.
 */
export const lightColors: SemanticColors = {
  background: { default: p.ivory100 },
  surface: { default: p.ivory50, elevated: p.ivory50, soft: p.parchment200 },
  text: {
    primary: p.umber900,
    secondary: p.umber500,
    onAction: p.ivory50,
    onTeal: p.ivory50,
    onStatus: p.ivory50,
  },
  border: { subtle: p.sand300 },
  action: { primary: p.copper700, accent: p.copper600, hover: p.umber900, brass: p.brass500 },
  navigation: { base: p.teal900 },
  status: { success: p.green700, warning: p.copper700, error: p.red700, info: p.blue700 },
  feedback: { focus: p.teal600 },
  resource: { crystal: p.violet700 },
  effect: { highlight: p.brassHighlight },
};

export const darkColors: SemanticColors = {
  background: { default: p.ink950 },
  surface: {
    default: p.ink900,
    elevated: p.ink800,
    soft: p.ink800, // PROVISIONAL
  },
  text: {
    primary: p.ivory100,
    secondary: p.sand400,
    onAction: p.umber900,
    onTeal: p.ivory50, // PROVISIONAL (navigation.base is identical in both modes)
    onStatus: p.umber900, // PROVISIONAL — ivory on light status fills fails contrast
  },
  border: { subtle: p.ink600 },
  action: {
    primary: p.brass300,
    accent: p.brass300,
    hover: p.brass500, // PROVISIONAL
    brass: p.brass500,
  },
  navigation: { base: p.teal900 },
  status: { success: p.green200, warning: p.brass300, error: p.red200, info: p.blue200 },
  feedback: { focus: p.blue200 },
  resource: { crystal: p.violet200 },
  effect: { highlight: p.brassHighlight },
};

/** Token paths without a confirmed Figma value. Tracked in docs/DESIGN_QA_STATUS.md. */
export const provisionalSemanticTokens = [
  'dark.surface.soft',
  'dark.text.onTeal',
  'dark.text.onStatus',
  'dark.action.hover',
  'elevation.shadowColor',
  'opacity.*',
] as const;
