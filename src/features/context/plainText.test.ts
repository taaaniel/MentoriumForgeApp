import { markdownToPlainText } from './plainText';

describe('markdownToPlainText', () => {
  it('strips headings, emphasis, code ticks and bullets', () => {
    const md = '# Rola\nJesteś **English Coach**.\n- Mów _krótko_\n- Użyj `chunks`\n\n\n## Zasady';
    expect(markdownToPlainText(md)).toBe('Rola\nJesteś English Coach.\n• Mów krótko\n• Użyj chunks\n\nZasady');
  });

  it('leaves snake_case and plain text untouched', () => {
    expect(markdownToPlainText('user_id i a*b')).toBe('user_id i a*b');
  });
});
