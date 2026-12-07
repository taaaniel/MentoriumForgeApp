import { useCallback, useMemo, useState } from 'react';

import { useAppServices, useServiceQuery } from '@/app-services';
import { createKnowledgeService } from '@/domain';

import { flattenTree } from './knowledgeTree';

export function useKnowledgeMap() {
  const query = useServiceQuery(async (s) => {
    const topics = await s.repos.knowledge.listTopics();
    const due = await createKnowledgeService(s.repos).suggestNextTopics({ limit: 5 });
    return { topics, due };
  });
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const toggle = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  const allTopics = query.data?.topics;
  const rows = useMemo(() => flattenTree(allTopics ?? [], expanded), [allTopics, expanded]);
  return { ...query, rows, due: query.data?.due ?? [], toggle, isEmpty: query.data ? query.data.topics.length === 0 : false };
}

export function useTopicDetails(topicId: string) {
  const services = useAppServices();
  const query = useServiceQuery((s) => createKnowledgeService(s.repos).getTopicDetails(topicId), [topicId]);

  const rate = useCallback(
    async (score: number, note: string) => {
      await createKnowledgeService(services.repos).rateTopic(topicId, score, note);
      services.notifyDataChanged();
    },
    [services, topicId],
  );
  const remove = useCallback(async () => {
    await services.repos.knowledge.deleteTopic(topicId);
    services.notifyDataChanged();
  }, [services, topicId]);
  return { ...query, rate, remove };
}
