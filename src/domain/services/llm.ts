import type { LlmProvider } from '../../ai/types';
import type { LessonPlanRepository, Repositories } from '../repositories';
import type { Agent, Id, LessonPlan, ModelParameters } from '../types';

/** Provider + model + params chosen for an agent (agent override → default provider). */
export interface ResolvedProvider {
  readonly provider: LlmProvider;
  readonly model: string;
  readonly params: ModelParameters;
}

/** Injected by the app (src/ai) — the domain never constructs providers itself. */
export type ResolveProvider = (agent: Agent) => Promise<ResolvedProvider>;

/**
 * `LessonPlanRepository` has no `get(id)` in the current contract. Use it when
 * an implementation provides it (the in-memory one does); otherwise null.
 * TODO(contract): add `get(id: Id): Promise<LessonPlan | null>` to the port.
 */
export async function getLessonPlanById(repos: Repositories, id: Id): Promise<LessonPlan | null> {
  const repo: LessonPlanRepository & { get?: (id: Id) => Promise<LessonPlan | null> } = repos.lessonPlans;
  return repo.get ? repo.get(id) : null;
}

/** Links an optional external signal to a fresh controller (Hermes lacks AbortSignal.any). */
export function linkAbort(external?: AbortSignal): AbortController {
  const controller = new AbortController();
  if (external) {
    if (external.aborted) controller.abort();
    else external.addEventListener('abort', () => controller.abort(), { once: true });
  }
  return controller;
}
