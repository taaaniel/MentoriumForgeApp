import { SelectionControl } from '../Checkbox/Checkbox';
import { RADIO_BUTTON_GLYPHS } from './RadioButton.styles';
import type { RadioButtonProps } from './RadioButton.types';

/**
 * Mentorium Forge RadioButton — Figma component set "RadioButton" (node 4:22909),
 * handoff 4:25113. Controlled exclusive choice; the whole row selects.
 *
 * Group semantics (named `radiogroup`, arrow-key movement on web) are the
 * responsibility of a future RadioGroup molecule — not designed yet.
 */
export function RadioButton({ selected, onChange, ...rest }: RadioButtonProps) {
  return (
    <SelectionControl
      {...rest}
      role="radio"
      selected={selected}
      glyphs={RADIO_BUTTON_GLYPHS}
      onActivate={() => {
        if (!selected) onChange?.(true);
      }}
    />
  );
}
