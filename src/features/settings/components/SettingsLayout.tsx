import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/design-system';
import { getSettingsLayoutStyles } from './SettingsLayout.styles';

export interface SettingsScreenProps {
  readonly children: ReactNode;
  /** Tab screens need the top inset; stack screens get it from the native header. */
  readonly edges?: readonly Edge[];
  readonly testID?: string;
}

/** Scrollable, keyboard-aware screen with a centred readable column (phones and tablets). */
export function SettingsScreen({ children, edges = ['bottom', 'left', 'right'], testID }: SettingsScreenProps) {
  const theme = useTheme();
  const styles = getSettingsLayoutStyles(theme);
  return (
    <SafeAreaView style={styles.flex} edges={edges}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          testID={testID}
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.column}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export interface PageHeadingProps {
  readonly eyebrow?: string;
  readonly title: string;
  readonly description?: string;
}

/** Figma "Page heading" (More 4:23595): eyebrow · H1 title · description. */
export function PageHeading({ eyebrow, title, description }: PageHeadingProps) {
  const styles = getSettingsLayoutStyles(useTheme());
  return (
    <View style={styles.heading}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </View>
  );
}

export interface SettingsSectionProps {
  readonly title: string;
  readonly description?: string;
  readonly children?: ReactNode;
  /** `card` (Figma Preferences 38:3919 option cards) or `plain` (list of cards below a heading). */
  readonly variant?: 'card' | 'plain';
  readonly testID?: string;
}

export function SettingsSection({ title, description, children, variant = 'card', testID }: SettingsSectionProps) {
  const styles = getSettingsLayoutStyles(useTheme());
  return (
    <View style={variant === 'card' ? styles.section : styles.sectionPlain} testID={testID}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {description ? <Text style={styles.sectionDescription}>{description}</Text> : null}
      {children}
    </View>
  );
}

export interface NoticeProps {
  readonly message: string | null | undefined;
  readonly tone?: 'info' | 'success' | 'error';
  readonly testID?: string;
}

/** Inline status line announced politely (errors assertively). Hidden when empty. */
export function Notice({ message, tone = 'info', testID }: NoticeProps) {
  const styles = getSettingsLayoutStyles(useTheme());
  if (!message) return null;
  const toneStyle = tone === 'error' ? styles.noticeError : tone === 'success' ? styles.noticeSuccess : styles.noticeInfo;
  return (
    <Text
      testID={testID}
      style={[styles.notice, toneStyle]}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
    >
      {message}
    </Text>
  );
}

/** Horizontal wrapping row (chips, buttons). */
export function WrapRow({ children }: { readonly children: ReactNode }) {
  const styles = getSettingsLayoutStyles(useTheme());
  return <View style={styles.row}>{children}</View>;
}
