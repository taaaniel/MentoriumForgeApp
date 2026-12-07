import { useCallback, useState } from 'react';

import { useAppServices, useServiceQuery } from '@/app-services';
import { parseSkillMarkdown, type AppSkill, type ParsedSkill } from '@/domain';

import { pickTextFile } from '../settings/fileTransfer';
import { errorMessage } from '../settings/strings';
import { skillStrings } from './strings';

const t = skillStrings.import;

export type ImportState =
  | { readonly status: 'idle' }
  | { readonly status: 'preview'; readonly skill: ParsedSkill; readonly fileName: string }
  | { readonly status: 'invalid'; readonly errors: readonly string[] };

const MARKDOWN_NAME = /\.(md|markdown|txt)$/i;

/** View-model of /settings/skills: list, active toggle and SKILL.md import (parse → preview → create). */
export function useSkills() {
  const { repos, notifyDataChanged } = useAppServices();
  const query = useServiceQuery(async ({ repos: r }) => {
    const list = await r.skills.list();
    return [...list].sort((a, b) => Number(b.builtIn) - Number(a.builtIn) || a.name.localeCompare(b.name, 'pl'));
  });
  const [importState, setImportState] = useState<ImportState>({ status: 'idle' });
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const setActive = useCallback(
    async (skill: AppSkill, isActive: boolean) => {
      setBusy(skill.id);
      setNotice(null);
      try {
        await repos.skills.update(skill.id, { isActive });
        notifyDataChanged();
      } catch (e) {
        setNotice({ tone: 'error', message: errorMessage(e) });
      } finally {
        setBusy(null);
      }
    },
    [notifyDataChanged, repos],
  );

  const pickImport = useCallback(async () => {
    setNotice(null);
    setBusy('import');
    try {
      const file = await pickTextFile({ mimeTypes: ['text/markdown', 'text/x-markdown', 'text/plain', 'application/octet-stream'] });
      if (!file) return;
      if (!MARKDOWN_NAME.test(file.name)) {
        setImportState({ status: 'invalid', errors: [t.wrongFile] });
        return;
      }
      const parsed = parseSkillMarkdown(file.text);
      if (!parsed.ok) {
        setImportState({ status: 'invalid', errors: parsed.errors });
        return;
      }
      if (await repos.skills.getBySlug(parsed.skill.slug)) {
        setImportState({ status: 'invalid', errors: [t.slugExists(parsed.skill.slug)] });
        return;
      }
      setImportState({ status: 'preview', skill: parsed.skill, fileName: file.name });
    } catch (e) {
      setNotice({ tone: 'error', message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }, [repos]);

  const confirmImport = useCallback(async () => {
    if (importState.status !== 'preview') return;
    const { skill } = importState;
    setBusy('import');
    try {
      await repos.skills.create({
        slug: skill.slug,
        name: skill.name,
        description: skill.description,
        instructions: skill.instructions,
        metadata: skill.metadata,
        version: skill.version ?? 1,
        isActive: true,
        builtIn: false,
      });
      setImportState({ status: 'idle' });
      setNotice({ tone: 'success', message: t.done(skill.name) });
      notifyDataChanged();
    } catch (e) {
      setNotice({ tone: 'error', message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }, [importState, notifyDataChanged, repos]);

  return {
    skills: query.data,
    loading: query.loading && !query.data,
    loadError: query.error,
    reload: query.reload,
    busy,
    notice,
    importState,
    setActive,
    pickImport,
    confirmImport,
    cancelImport: () => setImportState({ status: 'idle' }),
  };
}
