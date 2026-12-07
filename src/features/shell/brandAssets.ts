import type { ImageSourcePropType } from 'react-native';

/** Metro returns an asset id; the browser catalog (Vite) returns a URL string. */
function toImageSource(asset: number | string): ImageSourcePropType {
  return typeof asset === 'string' ? { uri: asset } : asset;
}

/**
 * Mento raster illustrations exported from Figma file OFUtwecR8agRQOvjxKxjzt on 2026-12-04
 * (originals in design/assets/mascot/).
 */
export const brandAssets = {
  /** Welcome screen illustration, node 13:1766 (330×337 dp), exported PNG @2x (660×674). */
  mentoWelcome: {
    source: toImageSource(require<number | string>('../../../design/assets/mascot/mento-welcome.png')),
    width: 330,
    height: 337,
    figmaNodeId: '13:1766',
  },
  /** "Brand / Mento illustrated mark" 38:318 (48×43 dp in the rail), exported PNG @3x. */
  mentoMark: {
    source: toImageSource(require<number | string>('../../../design/assets/mascot/mento-mark.png')),
    width: 48,
    height: 43,
    figmaNodeId: '38:318',
  },
} as const;
