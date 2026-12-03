import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { Lora_700Bold } from '@expo-google-fonts/lora/700Bold';
import { useFonts } from 'expo-font';

/**
 * Font files for every family referenced by tokens/primitives.ts `fontFamily`.
 * Keys MUST equal the fontFamily token values.
 */
export const fontAssets = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  JetBrainsMono_400Regular,
  Lora_700Bold,
} as const;

/** Returns [loaded, error]. Render a splash/placeholder until loaded is true. */
export function useDesignSystemFonts(): readonly [boolean, Error | null] {
  return useFonts(fontAssets);
}
