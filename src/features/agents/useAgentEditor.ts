import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

import { useAppServices, useServiceQuery } from '@/app-services';
import { AGENT_TEMPLATES, errorMessage, type Agent, type AgentTemplateId, type AiProviderConfig, type AppSkill } from '@/domain';

import { agentFormSchema, agentToForm, emptyAgentForm, formToAgentInput, templateToForm, type AgentFormValues } from './agentForm';

interface EditorData {
  readonly agent: Agent | null;
  readonly providers: readonly AiProviderConfig[];
  readonly skills: readonly AppSkill[];
}

/**
 * Agent editor view-model (react-hook-form + zod v4). `agentId` undefined →
 * new agent from a template (English Coach preselected).
 */
export function useAgentEditor(agentId: string | undefined) {
  const services = useAppServices();
  const data = useServiceQuery<EditorData>(
    async ({ repos }) => ({
      agent: agentId ? await repos.agents.get(agentId) : null,
      providers: await repos.providers.list(),
      skills: await repos.skills.list({ activeOnly: true }),
    }),
    [agentId],
  );
  const form = useForm<AgentFormValues>({ resolver: zodResolver(agentFormSchema), defaultValues: emptyAgentForm(), mode: 'onBlur' });
  const initialized = useRef(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [models, setModels] = useState<readonly string[]>([]);
  const [modelsState, setModelsState] = useState<{ loading: boolean; error: string | null }>({ loading: false, error: null });

  const { reset, getValues } = form;
  useEffect(() => {
    if (initialized.current || !data.data) return;
    const { agent, skills } = data.data;
    if (agent) reset(agentToForm(agent));
    else if (!agentId) reset(templateToForm(AGENT_TEMPLATES[0], skills));
    initialized.current = true;
  }, [agentId, data.data, reset]);

  const selectTemplate = useCallback(
    (templateId: AgentTemplateId) => {
      const current = getValues();
      if (templateId === 'custom') {
        reset({ ...emptyAgentForm(), providerId: current.providerId, model: current.model });
        return;
      }
      const template = AGENT_TEMPLATES.find((tpl) => tpl.templateId === templateId);
      if (template) reset(templateToForm(template, data.data?.skills ?? [], current));
    },
    [data.data, getValues, reset],
  );

  const fetchModels = useCallback(async () => {
    setModelsState({ loading: true, error: null });
    try {
      const providerId = getValues('providerId').trim() || null;
      // listModels ignores the model; a placeholder avoids "no default model" for fresh providers.
      const { provider } = await services.resolveProvider({ providerId, model: getValues('model').trim() || 'list-models' });
      setModels(await provider.listModels());
      setModelsState({ loading: false, error: null });
    } catch (error) {
      setModelsState({ loading: false, error: errorMessage(error) });
    }
  }, [getValues, services]);

  /** Resolves with the saved agent id, or null when invalid / failed. */
  const save = useCallback(
    () =>
      new Promise<string | null>((resolve) => {
        void form.handleSubmit(
          async (values) => {
            setSaveError(null);
            try {
              const input = formToAgentInput(values);
              const saved = agentId ? await services.repos.agents.update(agentId, input) : await services.repos.agents.create(input);
              services.notifyDataChanged();
              resolve(saved.id);
            } catch (error) {
              setSaveError(errorMessage(error));
              resolve(null);
            }
          },
          () => resolve(null),
        )();
      }),
    [agentId, form, services],
  );

  return {
    form,
    loading: !data.data && !data.error,
    loadError: data.error,
    notFound: Boolean(agentId && data.data && !data.data.agent),
    providers: data.data?.providers ?? [],
    skills: data.data?.skills ?? [],
    selectTemplate,
    fetchModels,
    models,
    modelsState,
    save,
    saveError,
  };
}
