// Font files resolve to an asset module id (Metro) or URL string (Vite).
declare module '*.ttf' {
  const asset: number | string;
  export default asset;
}
