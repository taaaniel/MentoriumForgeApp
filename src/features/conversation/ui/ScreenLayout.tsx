import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Icon, useTheme } from '@/design-system';

import { getScreenLayoutStyles } from './ScreenLayout.styles';

/**
 * Shared screen scaffolding for the learning-loop screens: safe areas,
 * keyboard avoidance, tablet max width and the Figma page header pattern
 * (eyebrow · Lora H1 · body-small subtitle, e.g. Session feedback 4:23676).
 * Candidate for promotion to `@/design-system/layouts` (lead decision).
 */

export function useScreenStyles() {
  return getScreenLayoutStyles(useTheme());
}

export interface ScreenProps {
  readonly children: ReactNode;
  /** Wrap content in a ScrollView (default true). */
  readonly scroll?: boolean;
  /** Fixed content under the scroll area (composer, bottom actions). */
  readonly footer?: ReactNode;
  /** Fixed content above the scroll area (top bar). */
  readonly header?: ReactNode;
  /** Tab screens skip the bottom edge (tab bar handles it). */
  readonly edges?: readonly Edge[];
  readonly testID?: string;
}

export function Screen({ children, scroll = true, footer, header, edges = ['top', 'left', 'right', 'bottom'], testID }: ScreenProps) {
  const styles = useScreenStyles();
  return (
    <SafeAreaView style={styles.safeArea} edges={edges} testID={testID}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.column}>
          {header}
          {scroll ? (
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {children}
            </ScrollView>
          ) : (
            <View style={styles.flex}>{children}</View>
          )}
          {footer}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export interface PageHeaderProps {
  readonly eyebrow?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly trailing?: ReactNode;
}

export function PageHeader({ eyebrow, title, subtitle, trailing }: PageHeaderProps) {
  const styles = useScreenStyles();
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}

export interface TopBarProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly onBack: () => void;
  readonly backLabel: string;
  readonly showBackLabel?: boolean;
  readonly trailing?: ReactNode;
}

/** Chat-style bar (Figma Voice session 4:23623): back chevron, name, status line, trailing actions. */
export function TopBar({ title, subtitle, onBack, backLabel, showBackLabel, trailing }: TopBarProps) {
  const theme = useTheme();
  const styles = getScreenLayoutStyles(theme);
  return (
    <View style={styles.topBar}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} style={styles.back} hitSlop={4}>
        <View style={styles.backArrow}>
          <Icon name="chevron-right" color={theme.colors.text.primary} size={theme.sizes.icon} />
        </View>
        {showBackLabel ? <Text style={styles.backLabel}>{backLabel}</Text> : null}
      </Pressable>
      <View style={styles.topBarText}>
        <Text style={styles.topBarTitle} accessibilityRole="header" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.topBarSubtitle}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}

export function SectionTitle({ children }: { readonly children: string }) {
  const styles = useScreenStyles();
  return (
    <Text style={styles.section} accessibilityRole="header">
      {children}
    </Text>
  );
}

/** Centered state content (loading / error / empty). */
export function Centered({ children }: { readonly children: ReactNode }) {
  const styles = useScreenStyles();
  return <View style={styles.center}>{children}</View>;
}
