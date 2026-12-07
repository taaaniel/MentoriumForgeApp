import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, ErrorMessage, useTheme } from '@/design-system';

import { getOnboardingStyles } from '../onboarding.styles';
import { stepProgress, type OnboardingStep } from '../steps';
import { onboardingStrings } from '../strings';

export interface OnboardingLayoutProps {
  readonly step: OnboardingStep;
  readonly title: string;
  readonly description?: string;
  readonly children: ReactNode;
  readonly primaryLabel?: string;
  readonly onPrimary: () => void;
  readonly primaryDisabled?: boolean;
  readonly saving?: boolean;
  readonly onBack?: () => void;
  readonly onSkip?: () => void;
  readonly error?: string | null;
}

/** Shared step scaffold (Figma 4:23289 / 4:23883 pattern). Keyboard-safe, scrollable, safe-area aware. */
export function OnboardingLayout({
  step,
  title,
  description,
  children,
  primaryLabel = onboardingStrings.next,
  onPrimary,
  primaryDisabled,
  saving,
  onBack,
  onSkip,
  error,
}: OnboardingLayoutProps) {
  const theme = useTheme();
  const styles = getOnboardingStyles(theme);
  const { current, total } = stepProgress(step);
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>{onboardingStrings.stepLabel(current, total)}</Text>
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              {description ? <Text style={styles.description}>{description}</Text> : null}
            </View>
            {children}
            {error ? <ErrorMessage title={onboardingStrings.saveError} description={error} /> : null}
            <View style={styles.actions}>
              <Button
                label={primaryLabel}
                showArrow
                fullWidth
                onPress={onPrimary}
                disabled={primaryDisabled}
                loading={saving}
              />
              {onSkip ? <Button label={onboardingStrings.skip} kind="ghost" fullWidth onPress={onSkip} /> : null}
              {onBack ? <Button label={onboardingStrings.back} kind="ghost" showArrow={false} fullWidth onPress={onBack} /> : null}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
