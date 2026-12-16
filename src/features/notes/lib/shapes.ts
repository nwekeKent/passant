import type { BoardShape } from '@/components/chess';

const sameSquares = (a: BoardShape, b: BoardShape) =>
  a.orig === b.orig && a.dest === b.dest;

/** Both sets, with `added` winning where they draw the same thing. */
export function mergeShapes(
  shapes: BoardShape[],
  added: BoardShape[],
): BoardShape[] {
  return [
    ...shapes.filter((shape) => !added.some((a) => sameSquares(a, shape))),
    ...added,
  ];
}

/** "e2 to e4, d5" */
export function describeShapes(shapes: BoardShape[]): string {
  return shapes
    .map(({ orig, dest }) => (dest ? `${orig} to ${dest}` : orig))
    .join(', ');
}
