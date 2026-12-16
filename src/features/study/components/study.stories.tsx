import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { SolveBoard } from '@/components/chess';

import { GradeButtons } from './grade-buttons';
import { PuzzleFacts } from './puzzle-facts';

const puzzle = {
  id: '00sHx',
  fen: 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17',
  moves: ['e8d7', 'a2e6', 'd7d8', 'f7f8'],
  rating: 1760,
  topics: ['mateIn2', 'middlegame'],
} satisfies Parameters<typeof PuzzleFacts>[0]['puzzle'];

const meta = { title: 'Study/Study' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Solving: Story = {
  render: () => (
    <div className="w-80">
      <SolveBoard
        problem={{ ...puzzle, opponentStarts: true }}
        onEnd={() => {}}
      />
    </div>
  ),
};
export const Grades: Story = {
  render: () => (
    <div className="max-w-md">
      <GradeButtons
        intervals={{ 1: '1 day', 2: '2 days', 3: '3 days', 4: '8 days' }}
        onGrade={() => {}}
      />
    </div>
  ),
};
export const Facts: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <PuzzleFacts puzzle={puzzle} />
    </div>
  ),
};
