import type { BookNode } from './content';
import { placeText, type PlacedNode } from './text';

it('keeps track of where each piece of text is', () => {
  const nodes: BookNode[] = [
    { tag: 'h2', children: ['Game 1'] },
    '\n',
    {
      tag: 'p',
      children: [{ tag: 'strong', children: ['1.e4'] }, '\n  e5 ', '2.Nf3'],
    },
    { tag: 'p', children: ['Next', { tag: 'br', children: [] }, 'line'] },
  ];
  const { text, headings, nodes: placed } = placeText(nodes);
  expect(text.split('\n').map((l) => l.trim())).toEqual([
    'Game 1',
    '',
    '1.e4   e5 2.Nf3',
    'Next',
    'line',
    '',
  ]);
  expect(headings).toEqual([0]);
  const check = (node: PlacedNode) => {
    if ('text' in node) {
      expect(text.slice(node.start, node.start + node.text.length)).toBe(
        node.text.replace(/\s/g, ' '),
      );
    } else node.children.forEach(check);
  };
  placed.forEach(check);
});

const table = (...rows: string[][]): BookNode => ({
  tag: 'table',
  children: rows.map((cells) => ({
    tag: 'tr',
    children: cells.map((cell) => ({ tag: 'td', children: [cell] })),
  })),
});

it('leaves opening tables out, but keeps their place', () => {
  const { text, nodes } = placeText([
    table(['1', 'e4 e5', 'd4 d5'], ['2', 'Nf3 Nc6', 'c4 e6']),
    'After',
  ]);
  expect(text.trim()).toBe('After');
  expect(nodes[0]).toMatchObject({ openingTable: true });
  expect(text.indexOf('After')).toBe((nodes[1] as { start: number }).start);
});

it('knows one with a move on each line of a cell', () => {
  const cell = (a: string, b: string): BookNode => ({
    tag: 'td',
    children: [a, { tag: 'br', children: [] }, b],
  });
  const row: BookNode = {
    tag: 'tr',
    children: [cell('Ba4', 'Nf6'), cell('Bxc6', 'dxc6')],
  };
  const { text } = placeText([{ tag: 'table', children: [row] }]);
  expect(text.trim()).toBe('');
});

it('reads a score sheet', () => {
  const { text } = placeText([table(['1', 'e4', 'e5'], ['2', 'Nf3', 'Nc6'])]);
  expect(text.split(/\s+/).join(' ').trim()).toBe('1 e4 e5 2 Nf3 Nc6');
});
