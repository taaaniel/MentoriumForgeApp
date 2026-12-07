import { z } from 'zod';

import { extractJsonObject, extractJsonValue, parseWithSchema } from './json';

describe('extractJsonObject', () => {
  it('parses plain JSON', () => {
    expect(extractJsonObject('{"a":1}')).toEqual({ a: 1 });
  });

  it('handles code fences with and without language tag', () => {
    expect(extractJsonObject('Here you go:\n```json\n{"a": [1, 2]}\n```\nThanks')).toEqual({ a: [1, 2] });
    expect(extractJsonObject('```\n{"b": true}\n```')).toEqual({ b: true });
  });

  it('skips leading prose and braces inside strings', () => {
    const text = 'Sure! Note {this} is not JSON. {"quote": "use } and { freely", "n": {"x": "\\"q\\""}} trailing';
    expect(extractJsonObject(text)).toEqual({ quote: 'use } and { freely', n: { x: '"q"' } });
  });

  it('returns null when there is no object', () => {
    expect(extractJsonObject('no json here')).toBeNull();
    expect(extractJsonObject('[1,2,3]')).toBeNull();
    expect(extractJsonObject('{"broken": ')).toBeNull();
  });

  it('extractJsonValue can return arrays', () => {
    expect(extractJsonValue('list: [1, {"a": 2}]')).toEqual([1, { a: 2 }]);
  });
});

describe('parseWithSchema', () => {
  const schema = z.object({
    score: z.number().min(0).max(100),
    mistakes: z.array(z.object({ original: z.string(), correction: z.string() })),
  });

  it('returns typed data on success', () => {
    const result = parseWithSchema('```json\n{"score": 80, "mistakes": [{"original": "a", "correction": "b"}]}\n```', schema);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const score: number = result.data.score;
      expect(score).toBe(80);
      expect(result.data.mistakes[0].correction).toBe('b');
    }
  });

  it('reports no_json', () => {
    const result = parseWithSchema('Przepraszam, nie mogę.', schema);
    expect(result).toEqual({ ok: false, error: { kind: 'no_json', message: expect.any(String), issues: [] } });
  });

  it('reports schema issues with paths', () => {
    const result = parseWithSchema('{"score": 120, "mistakes": [{"original": "a"}]}', schema);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe('schema');
      const paths = result.error.issues.map((i) => i.path);
      expect(paths).toEqual(expect.arrayContaining(['score', 'mistakes.0.correction']));
    }
  });
});
