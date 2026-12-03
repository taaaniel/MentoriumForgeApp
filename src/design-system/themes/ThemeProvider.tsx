import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { defaultThemeFamily, lightTheme, themeFamilies } from './themes';
import type { ColorSchemeName, Theme } from './types';

export type ThemePreference = ColorSchemeName | 'system';

export interface ThemeProviderProps {
  readonly children: ReactNode;
  /** 'system' follows the OS setting. */
  readonly preference?: ThemePreference;
  /** Theme family id (future civilizations). Unknown ids fall back to the default family. */
  readonly family?: string;
}

const ThemeContext = createContext<Theme>(lightTheme);

export function ThemeProvider({ children, preference = 'system', family = defaultThemeFamily }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const scheme: ColorSchemeName =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const theme = useMemo(() => {
    const themes = themeFamilies[family] ?? themeFamilies[defaultThemeFamily];
    return themes[scheme];
  }, [family, scheme]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
