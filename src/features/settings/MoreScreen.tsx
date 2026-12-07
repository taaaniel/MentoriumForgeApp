import { router } from 'expo-router';

import { ErrorMessage, SettingsItem } from '@/design-system';
import { PageHeading, SettingsScreen } from './components/SettingsLayout';
import { knowledgeRoutes } from '@/features/knowledge/routes';
import { knowledgeStrings } from '@/features/knowledge/strings';
import { planningRoutes } from '@/features/planning/routes';
import { planningStrings } from '@/features/planning/strings';
import { settingsRoutes } from './routes';
import { settingsStrings } from './strings';
import { appVersion, useMoreSummary } from './useMoreSummary';

const s = settingsStrings.more;

/**
 * More tab — Figma Screen / Mobile / More (4:23563): page heading + SettingsItem
 * cards (4:23016) with eyebrow "OTWÓRZ". Row set follows the MVP scope (no City,
 * no Progress/Calendar here — those live in other tabs).
 */
export function MoreScreen() {
  const { data, error, reload } = useMoreSummary();
  return (
    <SettingsScreen edges={['top', 'left', 'right']} testID="more-screen">
      <PageHeading eyebrow={s.eyebrow} title={s.title} description={s.description} />
      {error ? (
        <ErrorMessage
          title={s.loadError}
          description={error}
          action={{ label: settingsStrings.common.retry, onPress: reload }}
        />
      ) : null}
      <SettingsItem
        eyebrow={s.open}
        title={data?.displayName ?? s.profileTitle}
        description={s.profileDescription(data?.displayName ?? null)}
        onPress={() => router.push(settingsRoutes.profile)}
        testID="more-profile"
      />
      <SettingsItem
        eyebrow={s.open}
        title={s.providersTitle}
        description={
          data
            ? data.providerCount === 0
              ? s.providersNone
              : s.providersDescription(data.providerCount, data.defaultProviderName)
            : undefined
        }
        onPress={() => router.push(settingsRoutes.providers)}
        testID="more-providers"
      />
      <SettingsItem
        eyebrow={s.open}
        title={s.memoryTitle}
        description={data ? s.memoryDescription(data.activeMemory, data.proposedMemory) : undefined}
        onPress={() => router.push(settingsRoutes.memory)}
        testID="more-memory"
      />
      <SettingsItem
        eyebrow={s.open}
        title={s.skillsTitle}
        description={data ? s.skillsDescription(data.skillCount, data.activeSkillCount) : undefined}
        onPress={() => router.push(settingsRoutes.skills)}
        testID="more-skills"
      />
      <SettingsItem
        eyebrow={s.open}
        title={s.backupTitle}
        description={s.backupDescription}
        onPress={() => router.push(settingsRoutes.backup)}
        testID="more-backup"
      />
      <SettingsItem
        eyebrow={s.open}
        title={knowledgeStrings.cardTitle}
        description={knowledgeStrings.moreDescription}
        onPress={() => router.push(knowledgeRoutes.map)}
        testID="more-knowledge"
      />
      <SettingsItem
        eyebrow={s.open}
        title={planningStrings.more.calendarTitle}
        description={planningStrings.more.calendarDescription}
        onPress={() => router.push(planningRoutes.calendar)}
        testID="more-calendar"
      />
      <SettingsItem
        eyebrow={s.open}
        title={planningStrings.more.statsTitle}
        description={planningStrings.more.statsDescription}
        onPress={() => router.push(planningRoutes.stats)}
        testID="more-stats"
      />
      <SettingsItem
        eyebrow={s.aboutEyebrow}
        title={s.aboutTitle}
        description={s.aboutDescription(appVersion())}
        readOnly
        testID="more-about"
      />
    </SettingsScreen>
  );
}
