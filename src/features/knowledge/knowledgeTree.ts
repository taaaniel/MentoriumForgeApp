import type { KnowledgeTopic } from '@/domain';

export type MasteryStatus = 'mastered' | 'learning' | 'todo';

export function masteryStatus(mastery: number): MasteryStatus {
  if (mastery >= 80) return 'mastered';
  if (mastery >= 40) return 'learning';
  return 'todo';
}

export interface TreeRow {
  readonly topic: KnowledgeTopic;
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly expanded: boolean;
}

/**
 * Flattens topics into depth-first rows (siblings by name), showing children
 * only of expanded topics. Orphans (missing parent) are treated as roots.
 */
export function flattenTree(topics: readonly KnowledgeTopic[], expanded: ReadonlySet<string>): TreeRow[] {
  const ids = new Set(topics.map((t) => t.id));
  const children = new Map<string | null, KnowledgeTopic[]>();
  for (const topic of topics) {
    const key = topic.parentId && ids.has(topic.parentId) ? topic.parentId : null;
    children.set(key, [...(children.get(key) ?? []), topic]);
  }
  const rows: TreeRow[] = [];
  const visit = (parentId: string | null, depth: number): void => {
    const siblings = [...(children.get(parentId) ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'pl'));
    for (const topic of siblings) {
      const hasChildren = (children.get(topic.id)?.length ?? 0) > 0;
      const isOpen = expanded.has(topic.id);
      rows.push({ topic, depth, hasChildren, expanded: isOpen });
      if (hasChildren && isOpen) visit(topic.id, depth + 1);
    }
  };
  visit(null, 0);
  return rows;
}

/** Validates the manual rating field: integer 0–100. */
export function parseScore(text: string): number | null {
  if (!/^\d{1,3}$/.test(text.trim())) return null;
  const n = Number(text.trim());
  return n >= 0 && n <= 100 ? n : null;
}
