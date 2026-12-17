import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { SolveBoard } from '@/components/chess';
import { movesToTree } from '@/lib/chess/line';
import { mainLine } from '@/lib/chess/move-tree';
import { newCardState } from '@/lib/study/scheduler';

import { GradeButtons } from './grade-buttons';
import { PuzzleFacts } from './puzzle-facts';
import { CardLines } from './card-lines';
import { LineList } from './line-list';
import { PractiseLine } from './practise-line';

const puzzle = {
  id: '00sHx',
  fen: 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17',
  moves: ['e8d7', 'a2e6', 'd7d8', 'f7f8'],
  rating: 1760,
  topics: ['mateIn2', 'middlegame'],
} satisfies Parameters<typeof PuzzleFacts>[0]['puzzle'];

const italian = {
  id: 1,
  name: 'Italian Game: Quiet Italian',
  side: 'white' as const,
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
  positionKeys: ['start', 'k1', 'k2', 'k3', 'k4'],
  createdAt: 0,
};
const spanish = {
  ...italian,
  id: 2,
  name: 'Ruy Lopez: Exchange',
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
};
const card = {
  id: 1,
  kind: 'opening' as const,
  refId: 0,
  positionKey: 'k4',
  fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
  answer: 'Bc4',
  alsoGood: ['Bb5'],
  fsrs: newCardState(0),
  due: 0,
};
const queryClient = new QueryClient();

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
export const YourLines: Story = {
  render: () => <LineList lines={[italian, { ...spanish, side: 'black' }]} />,
};
export const AfterAnOpeningCard: Story = {
  render: () => (
    <QueryClientProvider client={queryClient}>
      <div className="flex flex-col gap-3">
        <CardLines card={card} lines={[italian, spanish]} answer="Bc4" />
      </div>
    </QueryClientProvider>
  ),
};
export const PractiseALine: Story = {
  render: () => {
    const tree = movesToTree(italian.moves);
    return (
      <QueryClientProvider client={queryClient}>
        <PractiseLine tree={tree} currentId={mainLine(tree).at(-1)!.id} />
      </QueryClientProvider>
    );
  },
};
