import { Image, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, useTheme } from '@/design-system';

import { brandAssets } from '../../shell/brandAssets';
import { getOnboardingStyles } from '../onboarding.styles';
import { useOnboardingStep } from '../useOnboardingNavigation';
import { onboardingStrings as t } from '../strings';

/** Figma "Screen / Mobile / Welcome" 4:23274 (mascot 13:1766). Pagination dots (13:1769) omitted. */
export function WelcomeScreen() {
  const theme = useTheme();
  const styles = getOnboardingStyles(theme);
  const { goNext } = useOnboardingStep('welcome');
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.welcome}>
        <Image
          source={brandAssets.mentoWelcome.source}
          style={styles.mascot}
          resizeMode="contain"
          accessible
          accessibilityRole="image"
          accessibilityLabel={t.welcome.mascotLabel}
          accessibilityIgnoresInvertColors
        />
        <Text style={styles.welcomeTitle} accessibilityRole="header">
          {t.welcome.title}
        </Text>
        <Text style={styles.welcomeTagline}>{t.welcome.tagline}</Text>
        <Text style={styles.welcomeBody}>{t.welcome.body}</Text>
        <Button label={t.welcome.start} showArrow fullWidth onPress={goNext} testID="onboarding-start" />
        <Text style={styles.welcomeFootnote}>{t.welcome.noAccount}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
