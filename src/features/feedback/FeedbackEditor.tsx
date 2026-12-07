import { useState } from 'react';
import { View } from 'react-native';

import { Button, Input } from '@/design-system';
import type { AnalysisMistake, SessionAnalysis } from '@/domain';

import { SectionTitle, useScreenStyles } from '../conversation/ui/ScreenLayout';
import { feedbackStrings as t } from './strings';
import { splitList } from './suggestions';

interface Draft {
  summary: string;
  overall: string;
  details: Record<string, string>;
  strengths: string;
  knowledgeGaps: string;
  recommendations: string;
  mistakes: AnalysisMistake[];
}

function toDraft(a: SessionAnalysis): Draft {
  return {
    summary: a.summary,
    overall: String(a.scores.overall),
    details: Object.fromEntries(Object.entries(a.scores.details).map(([k, v]) => [k, String(v)])),
    strengths: a.strengths.join('\n'),
    knowledgeGaps: a.knowledgeGaps.join('\n'),
    recommendations: a.recommendations.join('\n'),
    mistakes: a.mistakes.map((m) => ({ ...m })),
  };
}

/** 0–100 integer or null. */
export function parseScore(value: string): number | null {
  if (!/^\s*\d{1,3}\s*$/.test(value)) return null;
  const n = Number(value);
  return n >= 0 && n <= 100 ? n : null;
}

/** Merges the draft into the base analysis; null when a score is invalid. */
export function draftToAnalysis(base: SessionAnalysis, draft: Draft): SessionAnalysis | null {
  const overall = parseScore(draft.overall);
  if (overall === null) return null;
  const details: Record<string, number> = {};
  for (const [k, v] of Object.entries(draft.details)) {
    const n = parseScore(v);
    if (n === null) return null;
    details[k] = n;
  }
  const lines = (text: string) => splitList(text, /\n/);
  return {
    ...base,
    summary: draft.summary.trim(),
    strengths: lines(draft.strengths),
    knowledgeGaps: lines(draft.knowledgeGaps),
    recommendations: lines(draft.recommendations),
    mistakes: draft.mistakes.filter((m) => m.original.trim() && m.correction.trim()),
    scores: { overall, details },
  };
}

export interface FeedbackEditorProps {
  readonly analysis: SessionAnalysis;
  readonly saving: boolean;
  readonly onSave: (edited: SessionAnalysis) => void;
  readonly onCancel: () => void;
}

/** Edit form for the user's version of the analysis (pending design: built from Input + Button). */
export function FeedbackEditor({ analysis, saving, onSave, onCancel }: FeedbackEditorProps) {
  const styles = useScreenStyles();
  const [draft, setDraft] = useState<Draft>(() => toDraft(analysis));
  const [invalid, setInvalid] = useState(false);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setMistake = (index: number, patch: Partial<AnalysisMistake>) =>
    set('mistakes', draft.mistakes.map((m, i) => (i === index ? { ...m, ...patch } : m)));

  const save = () => {
    const result = draftToAnalysis(analysis, draft);
    setInvalid(result === null);
    if (result) onSave(result);
  };

  return (
    <View style={styles.stack}>
      <Input label={t.summary} value={draft.summary} onChangeText={(v) => set('summary', v)} multiline />
      <Input
        label={t.overall}
        value={draft.overall}
        onChangeText={(v) => set('overall', v)}
        keyboardType="number-pad"
        status={invalid && parseScore(draft.overall) === null ? 'error' : 'default'}
        helperText={invalid && parseScore(draft.overall) === null ? t.invalidScore : undefined}
      />
      {Object.keys(draft.details).map((name) => (
        <Input
          key={name}
          label={t.scoreDetail(name)}
          value={draft.details[name] ?? ''}
          onChangeText={(v) => set('details', { ...draft.details, [name]: v })}
          keyboardType="number-pad"
          status={invalid && parseScore(draft.details[name] ?? '') === null ? 'error' : 'default'}
          helperText={invalid && parseScore(draft.details[name] ?? '') === null ? t.invalidScore : undefined}
        />
      ))}
      <Input label={t.strengths} helperText={t.listHint} value={draft.strengths} onChangeText={(v) => set('strengths', v)} multiline />
      <SectionTitle>{t.mistakes}</SectionTitle>
      {draft.mistakes.map((m, i) => (
        <View key={`mistake-${i}`} style={styles.stackTight}>
          <Input label={`${t.original} ${i + 1}`} value={m.original} onChangeText={(v) => setMistake(i, { original: v })} multiline />
          <Input label={t.correction} value={m.correction} onChangeText={(v) => setMistake(i, { correction: v })} multiline />
          <Input label={t.explanation} value={m.explanation} onChangeText={(v) => setMistake(i, { explanation: v })} multiline />
          <View style={styles.row}>
            <Button
              label={t.removeMistake}
              kind="ghost"
              size="small"
              onPress={() => set('mistakes', draft.mistakes.filter((_, j) => j !== i))}
            />
          </View>
        </View>
      ))}
      <Input label={t.knowledgeGaps} helperText={t.listHint} value={draft.knowledgeGaps} onChangeText={(v) => set('knowledgeGaps', v)} multiline />
      <Input
        label={t.recommendations}
        helperText={t.listHint}
        value={draft.recommendations}
        onChangeText={(v) => set('recommendations', v)}
        multiline
      />
      <View style={styles.row}>
        <Button label={t.save} onPress={save} loading={saving} />
        <Button label={t.cancel} kind="outline" onPress={onCancel} disabled={saving} />
      </View>
    </View>
  );
}
