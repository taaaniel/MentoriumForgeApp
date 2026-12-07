import { SelectionControl } from '../Checkbox/Checkbox';
import { SWITCH_GLYPHS } from './Switch.styles';
import type { SwitchProps } from './Switch.types';

/**
 * Mentorium Forge Switch — Figma component set "Switch" (node 4:22921),
 * handoff 4:25131. Controlled on/off setting that applies immediately.
 *
 * Custom control (not the platform Switch) because Figma draws a glyph row.
 * Role `switch` + checked state on native; `aria-checked` on web.
 * No motion: the approved design has no thumb to animate.
 */
export function Switch({ value, onChange, ...rest }: SwitchProps) {
  return (
    <SelectionControl
      {...rest}
      role="switch"
      selected={value}
      glyphs={SWITCH_GLYPHS}
      onActivate={() => onChange?.(!value)}
    />
  );
}
