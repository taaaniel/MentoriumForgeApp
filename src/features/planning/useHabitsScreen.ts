import { useCallback, useEffect, useState } from 'react';

import { DEFAULT_QUIET_HOURS, isValidTime, loadQuietHours, saveQuietHours, type QuietHours } from '@/notifications/quietHours';
import { remindersSuppressedByQuietHours } from '@/notifications/reminderPlan';

import { markHabitDone, resyncReminders, useHabitsData, usePlanningServices, type ReminderSyncResult } from './habitsData';
import { planningStrings as t } from './strings';

export function useHabitsScreen() {
  const services = usePlanningServices();
  const query = useHabitsData();
  const [message, setMessage] = useState<string | null>(null);
  const [quiet, setQuiet] = useState<QuietHours>(DEFAULT_QUIET_HOURS);
  const [quietError, setQuietError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadQuietHours().then((q) => {
      if (!cancelled) setQuiet(q);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const report = (result: ReminderSyncResult) => {
    setMessage(result === 'denied' ? t.habits.reminderDenied : result === 'error' ? t.habits.reminderUnavailable : null);
  };

  const setActive = useCallback(
    async (habitId: string, isActive: boolean) => {
      await services.repos.habits.update(habitId, { isActive });
      services.notifyDataChanged();
      report(await resyncReminders(services, { askPermission: isActive }));
    },
    [services],
  );

  const markDone = useCallback(
    async (habitId: string) => {
      const habit = query.data?.rows.find((r) => r.habit.id === habitId)?.habit;
      if (!habit) return;
      await markHabitDone(services, habit, new Date());
      services.notifyDataChanged();
    },
    [services, query.data],
  );

  const saveQuiet = useCallback(
    async (next: QuietHours) => {
      if (!isValidTime(next.start) || !isValidTime(next.end)) {
        setQuietError(t.quiet.invalid);
        return;
      }
      setQuietError(null);
      setQuiet(next);
      await saveQuietHours(next);
      report(await resyncReminders(services, { askPermission: false }));
    },
    [services],
  );

  const suppressed = query.data
    ? remindersSuppressedByQuietHours(query.data.rows.map((r) => r.habit), quiet).length
    : 0;

  return { ...query, message, quiet, quietError, suppressed, setActive, markDone, saveQuiet };
}
