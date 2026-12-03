/**
 * ESM replacement for `@react-native/assets-registry/registry` in the browser
 * Storybook. The upstream file is CommonJS (`module.exports = …`), which Vite
 * inlines untransformed inside react-native-svg's web build and crashes.
 * react-native-svg only uses it to resolve bundler image assets; the design
 * system does not pass asset ids to SVG, so a minimal registry is sufficient.
 */
export interface PackagerAsset {
  readonly __packager_asset?: boolean;
  readonly width?: number;
  readonly height?: number;
  readonly scales: readonly number[];
  readonly hash?: string;
  readonly name?: string;
  readonly type?: string;
  readonly httpServerLocation?: string;
}

const assets: PackagerAsset[] = [];

export function registerAsset(asset: PackagerAsset): number {
  return assets.push(asset);
}

export function getAssetByID(assetId: number): PackagerAsset | undefined {
  return assets[assetId - 1];
}
