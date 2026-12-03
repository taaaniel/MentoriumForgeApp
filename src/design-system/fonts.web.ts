import Inter_400Regular from '@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf';
import Inter_500Medium from '@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf';
import Inter_600SemiBold from '@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf';
import JetBrainsMono_400Regular from '@expo-google-fonts/jetbrains-mono/400Regular/JetBrainsMono_400Regular.ttf';
import Lora_700Bold from '@expo-google-fonts/lora/700Bold/Lora_700Bold.ttf';
import { useFonts } from 'expo-font';

/**
 * Web variant of fonts.ts (browser Storybook via Vite, and Expo web via Metro).
 * The @expo-google-fonts entry modules use CommonJS `require('./x.ttf')`, which
 * Vite cannot evaluate in the browser; importing the .ttf files directly gives
 * bundler asset URLs instead. Keys MUST equal the fontFamily token values.
 */
export const fontAssets = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  JetBrainsMono_400Regular,
  Lora_700Bold,
} as const;

export function useDesignSystemFonts(): readonly [boolean, Error | null] {
  return useFonts(fontAssets);
}
