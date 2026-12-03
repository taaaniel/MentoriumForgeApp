// Empty module. Replaces expo-modules-core `ts-declarations/global`, a type-only
// file whose compiled JS re-imports type names that do not exist at runtime
// (breaks native browser ESM in the Vite dev server).
export {};
