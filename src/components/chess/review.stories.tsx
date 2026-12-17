import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { LABELS } from '@/lib/review/classify';

import { EvalGraph } from './eval-graph';
import { MoveBadge } from './move-badge';
import { MoveVerdict } from './move-verdict';
import { ReviewSummary } from './review-summary';

const meta = {
  title: 'Chess/Review',
  decorators: [
    (Story) => (
      <div className="max-w-96 rounded-lg border border-line bg-card p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const scores = [20, 30, 25, 40, -60, -40, -45, 180, 150, 400, 380, 900].map(
  (cp) => ({ cp }),
);

function Graph() {
  const [ply, setPly] = useState(4);
  return (
    <EvalGraph
      scores={scores}
      labels={scores.slice(1).map((_, i) => `${i + 1}.a3`)}
      marks={[
        { ply: 4, mark: 'inaccuracy' },
        { ply: 7, mark: 'blunder' },
        { ply: 9, mark: 'mistake' },
      ]}
      ply={ply}
      onSelect={setPly}
    />
  );
}

export const EvaluationGraph: Story = { render: () => <Graph /> };

export const Verdicts: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <MoveVerdict label="book" move="1.e4" />
      <MoveVerdict label="best" move="9.Nf3" />
      <MoveVerdict label="excellent" move="10.d4" better="O-O" />
      <MoveVerdict label="good" move="11.a3" better="O-O" />
      <MoveVerdict label="inaccuracy" move="12…h6" better="Re8" />
      <MoveVerdict label="mistake" move="13…Kh8" better="Re8" />
      <MoveVerdict label="blunder" move="14…Qd7" better="Re8" />
    </div>
  ),
};

const counts = {
  book: 5,
  best: 12,
  excellent: 6,
  good: 4,
  inaccuracy: 2,
  mistake: 1,
  blunder: 0,
};

export const Badges: Story = {
  render: () => (
    <div className="flex gap-2">
      {LABELS.map((label) => (
        <MoveBadge key={label} label={label} className="w-9" />
      ))}
    </div>
  ),
};

export const Summary: Story = {
  render: () => (
    <ReviewSummary
      white={{ name: 'Reti', accuracy: 94.2, counts }}
      black={{
        name: 'A player with quite a long name',
        accuracy: 61.7,
        counts: { ...counts, mistake: 3, blunder: 2 },
      }}
    />
  ),
};
