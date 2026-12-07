import { ContentRow } from '../ListItem/ListItem';
import type { SettingsItemProps } from './SettingsItem.types';

/**
 * Mentorium Forge SettingsItem — Figma component "SettingsItem" (4:23016), handoff 4:25419.
 *
 * - Navigation row (`onPress`): role button named "title, value" (handoff:
 *   "use a named destination; disclose current status"); chevron shown by default,
 *   as on the Settings screen 4:23840.
 * - `control` (e.g. Switch): the control is the only focusable element.
 * - `readOnly`: static, grouped "title, value", no chevron.
 * - Never put secrets in `description` (handoff: "mask keys; do not expose values").
 */
export function SettingsItem({ readOnly = false, onPress, showChevron, ...rest }: SettingsItemProps) {
  const pressable = !readOnly && onPress !== undefined && rest.control === undefined;
  return (
    <ContentRow
      {...rest}
      onPress={readOnly ? undefined : onPress}
      showChevron={readOnly ? false : (showChevron ?? pressable)}
    />
  );
}
