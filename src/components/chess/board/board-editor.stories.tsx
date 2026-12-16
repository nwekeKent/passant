import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { START_FEN } from '@/lib/chess/position';
import { setupFromFen } from '@/lib/chess/setup';

import { BoardEditor } from './board-editor';

function Editor({ fen }: { fen: string }) {
  const [setup, setSetup] = useState(() => setupFromFen(fen));
  return (
    <div className="w-80">
      <BoardEditor value={setup} onChange={setSetup} />
    </div>
  );
}

const meta = {
  title: 'Chess/BoardEditor',
  component: Editor,
  args: { fen: START_FEN },
} satisfies Meta<typeof Editor>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Start: Story = {};
export const TwoKings: Story = {
  args: { fen: '4k3/8/8/8/8/8/8/K3K3 w - - 0 1' },
};
