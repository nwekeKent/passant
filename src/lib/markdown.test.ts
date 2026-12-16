import { parseInline, parseMarkdown, plainText } from './markdown';

describe('parseInline', () => {
  it('reads bold, italic and code, nested too', () => {
    expect(parseInline('Play **Nf3 _now_**, not `h3`')).toEqual([
      'Play ',
      {
        type: 'strong',
        children: ['Nf3 ', { type: 'em', children: ['now'] }],
      },
      ', not ',
      { type: 'code', text: 'h3' },
    ]);
  });

  it('leaves unfinished marks and markup alone', () => {
    for (const text of ['2 * 3', '**open', 'a_b_c', '<b>x</b>']) {
      expect(parseInline(text)).toEqual([text]);
    }
  });
});

describe('parseMarkdown', () => {
  it('splits headings, lists, quotes and paragraphs', () => {
    expect(
      parseMarkdown(
        '# Plan\nOne\ntwo\n\n- a\n- b\n\n> said\n1. First\n2. Then',
      ),
    ).toEqual([
      { type: 'heading', children: ['Plan'] },
      { type: 'paragraph', children: ['One\ntwo'] },
      { type: 'list', ordered: false, start: 1, items: [['a'], ['b']] },
      { type: 'quote', children: ['said'] },
      { type: 'list', ordered: true, start: 1, items: [['First'], ['Then']] },
    ]);
  });

  it('doesn’t take moves for a numbered list', () => {
    expect(parseMarkdown('12. Nf3 Nc6\n13. O-O d5')).toEqual([
      { type: 'paragraph', children: ['12. Nf3 Nc6\n13. O-O d5'] },
    ]);
  });
});

it('flattens a note to one line', () => {
  expect(plainText('# Plan\n\n- **a**\n- `b`\n\nc\nd')).toBe('Plan a · b c d');
  expect(plainText('')).toBe('');
});
