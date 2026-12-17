import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/tanstack-react';

import {
  addMove,
  backToMainLine,
  mainLine,
  type NodeId,
} from '@/lib/chess/move-tree';
import { parsePgn } from '@/lib/chess/pgn';

import { MoveList } from './move-list';
import type { MoveMark } from './move-token';
import { VariationPath } from './variation-path';

const [{ tree: book }] = parsePgn(
  `1. e4 e5 2. Nf3 Nc6 3. Bb5 { The Ruy Lopez. } a6 (3... Nf6 4. O-O (4. d3
  { quiet } Bc5) 4... Nxe4) (3... d6) 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 O-O!? *`,
);
const bb5 = mainLine(book)[4];
const own = addMove(book, bb5.id, { san: 'f5' }, 'user');
if ('error' in own) throw new Error(own.error);
const { tree } = own;

const meta = {
  title: 'Chess/MoveList',
  component: MoveList,
  args: { tree, currentId: null, onSelect: () => {} },
} satisfies Meta<typeof MoveList>;
export default meta;
type Story = StoryObj<typeof meta>;

const marks = new Map<string, MoveMark>([
  [mainLine(tree)[3].id, 'inaccuracy'],
  [mainLine(tree)[6].id, 'mistake'],
  [mainLine(tree)[11].id, 'blunder'],
]);

function Demo({ start, marked }: { start: NodeId; marked?: boolean }) {
  const [id, setId] = useState(start);
  return (
    <div className="max-w-96 rounded-lg border border-line bg-card p-3">
      <MoveList
        tree={tree}
        currentId={id}
        onSelect={setId}
        onDelete={() => {}}
        marks={marked ? marks : undefined}
      />
      <VariationPath
        tree={tree}
        currentId={id}
        meta="page 87"
        onBackToMainLine={() => setId(backToMainLine(tree, id))}
      />
    </div>
  );
}

export const OnTheMainLine: Story = {
  render: () => <Demo start={mainLine(tree)[8].id} />,
};

export const InANestedVariation: Story = {
  render: () => <Demo start={bb5.children[1].children[1].id} />,
};

export const Reviewed: Story = {
  render: () => <Demo start={mainLine(tree)[4].id} marked />,
};
