import type { KnowledgeTopic } from '@/domain';

import { flattenTree, masteryStatus, parseScore } from './knowledgeTree';

const topic = (id: string, parentId: string | null, name: string): KnowledgeTopic => ({
  id, parentId, name, path: [name], mastery: 10, nextReviewAt: null, createdAt: '', updatedAt: '',
});

describe('knowledgeTree', () => {
  const topics = [topic('b', 'a', 'React'), topic('a', null, 'Frontend'), topic('c', 'b', 'Rendering'), topic('z', null, 'Backend')];

  it('shows only roots until expanded, siblings sorted by name', () => {
    expect(flattenTree(topics, new Set()).map((r) => r.topic.id)).toEqual(['z', 'a']);
    const open = flattenTree(topics, new Set(['a', 'b']));
    expect(open.map((r) => [r.topic.name, r.depth])).toEqual([['Backend', 0], ['Frontend', 0], ['React', 1], ['Rendering', 2]]);
    expect(open.find((r) => r.topic.id === 'a')).toMatchObject({ hasChildren: true, expanded: true });
  });

  it('classifies mastery and parses scores', () => {
    expect([0, 39, 40, 79, 80, 100].map(masteryStatus)).toEqual(['todo', 'todo', 'learning', 'learning', 'mastered', 'mastered']);
    expect(['0', ' 55 ', '100'].map(parseScore)).toEqual([0, 55, 100]);
    expect(['', '101', '-1', '4.5', 'abc'].map(parseScore)).toEqual([null, null, null, null, null]);
  });
});
