import { useState } from 'react';

import type { Habit } from '@/domain';

import { resyncReminders, usePlanningServices, type ReminderSyncResult } from './habitsData';
import { validateHabit, type HabitFormErrors, type HabitFormValues } from './habits';
import { planningStrings as t } from './strings';

export const EMPTY_HABIT_FORM: HabitFormValues = {
  title: '',
  kind: 'conversation',
  agentId: null,
  targetMinutes: '20',
  reminderTime: '',
  isActive: true,
};

export const habitToForm = (h: Habit): HabitFormValues => ({
  title: h.title,
  kind: h.kind,
  agentId: h.agentId,
  targetMinutes: String(h.targetMinutes),
  reminderTime: h.reminderTime ?? '',
  isActive: h.isActive,
});

/** Form state for one habit; `initial` is read once (mount the form after the habit is loaded). */
export function useHabitEditor(habitId: string | undefined, initial: HabitFormValues) {
  const services = usePlanningServices();
  const [values, setValues] = useState<HabitFormValues>(initial);
  const [errors, setErrors] = useState<HabitFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const set = <K extends keyof HabitFormValues>(key: K, value: HabitFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  /** Returns the reminder result on success, null on validation/save failure. */
  const save = async (): Promise<ReminderSyncResult | null> => {
    const result = validateHabit(values, {
      title: t.habitEditor.errTitle,
      minutes: t.habitEditor.errMinutes,
      time: t.habitEditor.errTime,
      agent: t.habitEditor.errAgent,
    });
    setErrors(result.errors);
    if (!result.value) return null;
    setSaving(true);
    setSaveError(null);
    try {
      if (habitId) await services.repos.habits.update(habitId, result.value);
      else await services.repos.habits.create(result.value);
      services.notifyDataChanged();
      return await resyncReminders(services, { askPermission: result.value.isActive && result.value.reminderTime !== null });
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : t.common.saveError);
      return null;
    } finally {
      setSaving(false);
    }
  };

  return { values, set, errors, saving, saveError, save };
}
