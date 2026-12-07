/**
 * SettingsItem shares the content-row styles and token resolver with ListItem
 * (see ListItem.styles.ts): Figma SettingsItem 4:23016 and ListItem 4:23032 use
 * the same variables (card/fill, card/radius, border/subtle, text roles) and
 * the same metrics (padding 16/14, gap 5).
 */
export {
  createContentRowStyles as createSettingsItemStyles,
  resolveContentRowAppearance as resolveSettingsItemAppearance,
} from '../ListItem/ListItem.styles';
