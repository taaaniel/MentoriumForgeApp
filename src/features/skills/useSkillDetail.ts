import { useCallback, useState } from 'react';

import { useAppServices, useServiceQuery } from '@/app-services';
import { serializeSkillMarkdown, type Agent } from '@/domain';

import { safeFileName, shareTextFile } from '../settings/fileTransfer';
import { errorMessage } from '../settings/strings';
import { draftMetadata, validateSkillDraft, type SkillDraft, type SkillDraftErrors } from './skillForm';
import { skillStrings } from './strings';

const t = skillStrings.detail;

/**
 * View-model of /settings/skills/[id]: versioned edit (repos.skills.update keeps
 * history), version history, agent assignment, SKILL.md export and delete.
 */
export function useSkillDetail(skillId: string) {
  const { repos, notifyDataChanged } = useAppServices();
  const query = useServiceQuery(
    async ({ repos: r }) => {
      const skill = await r.skills.get(skillId);
      if (!skill) return { skill: null, history: [], agents: [] as Agent[] };
      const [previous, agents] = await Promise.all([r.skills.history(skillId), r.agents.list()]);
      // SQLite history includes the current version, the in-memory fake does not: normalise.
      const byVersion = new Map([skill, ...previous].map((s) => [s.version, s] as const));
      const history = [...byVersion.values()].sort((a, b) => b.version - a.version);
      return { skill, history, agents };
    },
    [skillId],
  );
  const skill = query.data?.skill ?? null;
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const run = useCallback(
    async (key: string, task: () => Promise<void>): Promise<boolean> => {
      setBusy(key);
      setNotice(null);
      try {
        await task();
        return true;
      } catch (e) {
        setNotice({ tone: 'error', message: errorMessage(e) });
        return false;
      } finally {
        setBusy(null);
      }
    },
    [],
  );

  /** Validates and saves a new version. Returns the validation errors (empty when valid). */
  const save = useCallback(async (draft: SkillDraft): Promise<SkillDraftErrors> => {
    if (!skill) return {};
    const found = validateSkillDraft(draft);
    if (Object.keys(found).length > 0) return found;
    await run('save', async () => {
      const updated = await repos.skills.update(skill.id, {
        name: draft.name.trim(),
        description: draft.description.trim(),
        instructions: draft.instructions.trim(),
        metadata: draftMetadata(skill, draft),
      });
      setNotice({ tone: 'success', message: t.saved(updated.version) });
      notifyDataChanged();
    });
    return {};
  }, [notifyDataChanged, repos, run, skill]);

  const setActive = (isActive: boolean) =>
    skill ? run('active', async () => {
      await repos.skills.update(skill.id, { isActive });
      notifyDataChanged();
    }) : Promise.resolve(false);

  const toggleAgent = (agent: Agent, assigned: boolean) =>
    run(`agent-${agent.id}`, async () => {
      const skillIds = assigned
        ? Array.from(new Set([...agent.skillIds, skillId]))
        : agent.skillIds.filter((id) => id !== skillId);
      await repos.agents.update(agent.id, { skillIds });
      notifyDataChanged();
    });

  const exportSkill = () =>
    skill ? run('export', async () => {
      const markdown = serializeSkillMarkdown({
        slug: skill.slug,
        name: skill.name,
        description: skill.description,
        instructions: skill.instructions,
        version: skill.version,
        metadata: skill.metadata,
      });
      await shareTextFile({
        fileName: `${safeFileName(skill.slug)}.SKILL.md`,
        content: markdown,
        mimeType: 'text/markdown',
        uti: 'net.daringfireball.markdown',
        dialogTitle: t.exportDialog,
      });
    }) : Promise.resolve(false);

  const remove = () =>
    skill && !skill.builtIn
      ? run('delete', async () => {
          for (const agent of query.data?.agents ?? []) {
            if (agent.skillIds.includes(skill.id)) {
              await repos.agents.update(agent.id, { skillIds: agent.skillIds.filter((id) => id !== skill.id) });
            }
          }
          await repos.skills.delete(skill.id);
          notifyDataChanged();
        })
      : Promise.resolve(false);

  return {
    skill,
    history: query.data?.history ?? [],
    agents: query.data?.agents ?? [],
    loading: query.loading && !query.data,
    loadError: query.error,
    notFound: !!query.data && !skill,
    reload: query.reload,
    busy,
    notice,
    save,
    setActive,
    toggleAgent,
    exportSkill,
    remove,
  };
}
