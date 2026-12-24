import type { Meta, StoryObj } from '@storybook/tanstack-react';
import { expect } from 'storybook/test';

import { Board } from './board';
import { MiniBoard } from './mini-board';
import { PromotionPicker } from './promotion-picker';

const FEN =
  'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4';

const meta = {
  title: 'Chess/Board',
  component: Board,
  args: { fen: FEN, lastMove: 'a7a6', label: 'After 3…a6' },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Board>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playable: Story = { args: { movable: true } };
export const FromBlack: Story = { args: { orientation: 'black' } };
export const Reviewed: Story = { args: { badge: 'blunder' } };
export const Mistake: Story = { args: { highlight: 'mistake' } };
export const Hint: Story = {
  args: {
    highlight: 'hint',
    shapes: [{ orig: 'b5', dest: 'c6', brush: 'green' }],
  },
};
export const InCheck: Story = {
  args: { fen: '4k3/8/8/8/8/8/8/4RK2 b - - 0 1', lastMove: undefined },
};

export const Mini: Story = {
  render: () => <MiniBoard fen={FEN} label="Diagram 34, after 3…a6" />,
};

export const Promotion: Story = {
  render: () => (
    <div className="relative size-80">
      <PromotionPicker color="white" onPick={() => {}} onCancel={() => {}} />
    </div>
  ),
  // Chessground sizes a piece as one square of a board: an eighth of this.
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole('button')) {
      const piece = button.querySelector('piece')!;
      await expect(piece.clientWidth).toBe(button.clientWidth);
      await expect(piece.clientHeight).toBe(button.clientHeight);
    }
  },
};

export const PromotionBlack: Story = {
  render: () => (
    <div className="relative size-80">
      <PromotionPicker color="black" onPick={() => {}} onCancel={() => {}} />
    </div>
  ),
};
