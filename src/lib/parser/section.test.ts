import { mainLine } from '@/lib/chess/move-tree';

import { readSection, type ReadExample } from './section';

const summary = ({ title, tree }: ReadExample) =>
  `${title ?? '-'}: ${mainLine(tree)
    .map((n) => n.san)
    .join(' ')}`;

describe('readSection', () => {
  it('finds each game, with its name', () => {
    const text = [
      'Open games',
      'After 1.e4 White wants the centre.',
      'Game 1',
      'A quick one.',
      '1.e4 e5 2.Nf3 (or 2.f4 exf4) 2...Nc6',
      'The plan',
      '3.Bb5 a6 1-0',
      'Morphy – Duke Karl, Paris 1858',
      '1.e4 e5 2.Nf3 d6',
      'Game 2',
      '1.d4 d5 2.c4 ½-½ 1.c4 e5 2.Nc3',
    ].join('\n');
    const examples = readSection(text, [0, text.indexOf('The plan')]);
    expect(examples.map(summary)).toEqual([
      'Game 1: e4 e5 Nf3 Nc6 Bb5 a6',
      'Morphy – Duke Karl, Paris 1858: e4 e5 Nf3 d6',
      'Game 2: d4 d5 c4',
      '-: c4 e5 Nc3',
    ]);
    for (const { tokens, start, end } of examples) {
      for (const token of tokens) {
        expect(text.slice(token.start, token.end)).toBe(token.text);
        expect(token.start).toBeGreaterThanOrEqual(start);
        expect(token.end).toBeLessThanOrEqual(end);
      }
    }
  });

  it('asks for a position when a line starts in the middle', () => {
    const text = 'Example 4\n23.Rd8+ Kg7 24.Qh6+';
    const [example] = readSection(text);
    const problem = example.tokens.find((t) => t.status === 'unreadable');
    expect(problem?.wrongStart).toBe(true);
    const [fixed] = readSection(text, [], {
      [example.start]: {
        startFen: '6k1/5p1p/5Qp1/8/8/8/8/3R2K1 w - - 0 1',
        source: 'setup',
      },
    });
    expect(summary(fixed)).toBe('Example 4: Rd8#');
  });

  it('takes the reader’s fixes, by place in the example', () => {
    const text = 'Intro\n1.e4 e5 2.Nf8 Nc6 3.Bb5';
    const [broken] = readSection(text);
    const bad = broken.tokens.find((t) => t.status === 'unreadable')!;
    const [fixed] = readSection(text, [], {
      [broken.start]: { fixes: { [bad.start - broken.start]: 'Nf3' } },
    });
    expect(summary(fixed)).toBe('-: e4 e5 Nf3 Nc6 Bb5');
  });

  it('says where a mentioned move belongs', () => {
    const [{ tokens, tree }] = readSection(
      '1.e4 e5 2.Nf3 Nc6. Now White can think about Bb5 or d4.',
    );
    const at = mainLine(tree).at(-1)!.id;
    expect(tokens.flatMap((t) => t.hint ?? [])).toMatchObject([
      { uci: 'f1b5', at },
      { uci: 'd2d4', at },
    ]);
  });

  it('leaves plain text alone', () => {
    expect(readSection('In 1858 Morphy went to Paris. See page 12.')).toEqual(
      [],
    );
  });
});
