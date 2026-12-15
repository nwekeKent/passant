import { parseText } from './parse';
import { toRows } from './rows';

const rows = (text: string) =>
  toRows(parseText(text).tokens).map((r) => [
    r.kind,
    r.depth,
    r.tokens.map((t) => t.text).join(' '),
  ]);

describe('toRows', () => {
  it('pairs moves, indents variations, and sets problems apart', () => {
    expect(rows('1.e4 e5 2.Nf3 Nc6 (2...d6 3.d4)\n87\n3.Bb6 a6 4.Ba4')).toEqual(
      [
        ['read', 0, '1. e4 e5'],
        ['read', 0, '2. Nf3 Nc6'],
        ['text', 1, '('],
        ['read', 1, '2... d6'],
        ['read', 1, '3. d4'],
        ['text', 0, ')'],
        ['skipped', 0, '87'],
        ['unreadable', 0, '3. Bb6'],
        ['waiting', 0, 'a6 4. Ba4'],
      ],
    );
  });

  it('keeps every token', () => {
    const { tokens } = parseText('1.e4 is good. 1...e5 and 12. Then 2.Nf3');
    expect(toRows(tokens).flatMap((r) => r.tokens)).toHaveLength(tokens.length);
  });
});
