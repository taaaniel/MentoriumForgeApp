/**
 * Resources with an approved Figma glyph (page 06, "Editable glyph grid" 13:487):
 * brass 13:707, crystal 13:694, parchment 13:713, fire 13:701.
 * Handoff 4:25473 also lists "Steam" and "Sovereign" stories, but no glyph or
 * copy exists for them in Figma — pending design.
 */
export type ResourceKind = 'brass' | 'crystal' | 'parchment' | 'fire';

/**
 * - `tile` — City "Resource balance" tiles (13:1894): glyph + amount, centred.
 * - `card` — component "ResourceBadge" (4:23028): eyebrow · amount · name.
 */
export type ResourceBadgeVariant = 'tile' | 'card';

export interface ResourceBadgeProps {
  readonly resource: ResourceKind;
  /** Whole units. Formatted with a Polish thousands separator ("1 250"). */
  readonly amount: number;
  /** Resource name; visible in the card, spoken in both. Defaults to the Polish name. */
  readonly name?: string;
  /** Card eyebrow. @default 'Zasób' (Figma 4:23029) */
  readonly eyebrow?: string;
  /** @default 'tile' */
  readonly variant?: ResourceBadgeVariant;
  /** Overrides the "name: amount" accessible name. */
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}
