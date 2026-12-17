import { lineToTree, treeToLine } from './line';

it('reads a line and writes it back', () => {
  expect(treeToLine(lineToTree('e4_c5_Nf3'))).toBe('e4_c5_Nf3');
  expect(treeToLine(lineToTree())).toBe('');
});

it('stops before a move that is not legal', () => {
  expect(treeToLine(lineToTree('e4_Ke4_e5'))).toBe('e4');
});
