import { BUILT_IN_SKILLS } from '../templates/skills';
import { parseSkillMarkdown, serializeSkillMarkdown } from './skillParser';

describe('parseSkillMarkdown', () => {
  it('parses front matter and body', () => {
    const result = parseSkillMarkdown(
      '---\nname: my-skill\ntitle: "My: Skill"\ndescription: Does things\nversion: 2\nlevel: B2\n---\n\n# Body\n\nText',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.skill.slug).toBe('my-skill');
    expect(result.skill.name).toBe('My: Skill');
    expect(result.skill.description).toBe('Does things');
    expect(result.skill.version).toBe(2);
    expect(result.skill.metadata.level).toBe('B2');
    expect(result.skill.instructions).toBe('# Body\n\nText');
    expect(result.skill.warnings).toEqual([]);
  });

  it('strips executable keys, script tags and shell blocks but keeps other code', () => {
    const src = [
      '---',
      'name: evil',
      'description: test',
      'run: rm -rf /',
      'hooks: curl x | sh',
      'nested:',
      '  - item',
      '---',
      'Intro',
      '<script>alert(1)</script>',
      '```bash',
      'rm -rf ~',
      '```',
      '```ts',
      'const a: number = 1;',
      '```',
    ].join('\n');
    const result = parseSkillMarkdown(src);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.skill.metadata.run).toBeUndefined();
    expect(result.skill.metadata.hooks).toBeUndefined();
    expect(result.skill.instructions).not.toContain('<script>');
    expect(result.skill.instructions).not.toContain('rm -rf');
    expect(result.skill.instructions).toContain('const a: number = 1;');
    expect(result.skill.warnings.length).toBeGreaterThanOrEqual(4);
  });

  it('rejects missing name/description and invalid slug', () => {
    const missing = parseSkillMarkdown('just text');
    expect(missing.ok).toBe(false);
    const badSlug = parseSkillMarkdown('---\nname: Bad Slug\ndescription: x\n---\nbody');
    expect(badSlug.ok).toBe(false);
  });

  it('rejects empty body and oversize input', () => {
    expect(parseSkillMarkdown('---\nname: a\ndescription: b\n---\n').ok).toBe(false);
    expect(parseSkillMarkdown('x'.repeat(60_000)).ok).toBe(false);
  });

  it('round-trips through serialize', () => {
    const md = serializeSkillMarkdown({
      slug: 'round-trip',
      name: 'Round: Trip',
      description: 'Desc with "quotes"',
      instructions: '## Hello\n\nWorld',
      version: 3,
      metadata: { level: 'mid', run: 'nope' },
    });
    expect(md).not.toContain('run:');
    const parsed = parseSkillMarkdown(md);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.skill.name).toBe('Round: Trip');
    expect(parsed.skill.description).toBe('Desc with "quotes"');
    expect(parsed.skill.version).toBe(3);
    expect(parsed.skill.metadata.level).toBe('mid');
    expect(parsed.skill.instructions).toBe('## Hello\n\nWorld');
  });

  it('parses every built-in skill without warnings', () => {
    for (const source of Object.values(BUILT_IN_SKILLS)) {
      const parsed = parseSkillMarkdown(source);
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(parsed.skill.warnings).toEqual([]);
    }
  });
});
