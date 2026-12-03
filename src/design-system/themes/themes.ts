import { darkColors, lightColors } from '../tokens/semantic';
import { createTheme } from './createTheme';
import type { ColorSchemeName, Theme } from './types';

export const lightTheme: Theme = createTheme({ id: 'mentorium-light', scheme: 'light', colors: lightColors });
export const darkTheme: Theme = createTheme({ id: 'mentorium-dark', scheme: 'dark', colors: darkColors });

/**
 * Theme families keyed by id. A future civilization/wallpaper theme registers a
 * light + dark pair here; components and business logic stay unchanged.
 */
export const themeFamilies: Readonly<Record<string, Readonly<Record<ColorSchemeName, Theme>>>> = {
  mentorium: { light: lightTheme, dark: darkTheme },
};

export const defaultThemeFamily = 'mentorium';
