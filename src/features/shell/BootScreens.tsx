import { ActivityIndicator, Image, Text, View } from 'react-native';

import { ErrorMessage, useTheme } from '@/design-system';

import { brandAssets } from './brandAssets';
import { getShellStyles } from './shell.styles';
import { shellStrings } from './strings';

/** Branded splash shown while the database and services boot. */
export function BootSplash() {
  const theme = useTheme();
  const styles = getShellStyles(theme);
  return (
    <View style={styles.bootScreen} accessibilityLabel={shellStrings.loading} accessible>
      <Image
        source={brandAssets.mentoMark.source}
        style={styles.bootMark}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <Text style={styles.bootTitle}>{shellStrings.appName}</Text>
      <Text style={styles.bootTagline}>{shellStrings.tagline}</Text>
      <ActivityIndicator color={theme.colors.action.accent} />
    </View>
  );
}

export function BootError({ message, onRetry }: { readonly message: string; readonly onRetry: () => void }) {
  const theme = useTheme();
  const styles = getShellStyles(theme);
  return (
    <View style={styles.bootScreen}>
      <ErrorMessage
        blocking
        title={shellStrings.bootErrorTitle}
        description={message}
        action={{ label: shellStrings.bootErrorRetry, onPress: onRetry }}
      />
    </View>
  );
}
