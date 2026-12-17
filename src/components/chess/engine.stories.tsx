import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { START_FEN } from '@/lib/chess/position';

import { EnginePanel } from './engine-panel';
import { EvalBar } from './eval-bar';

const meta = {
  title: 'Chess/Engine',
  component: EnginePanel,
  args: {
    fen: START_FEN,
    source: 'local',
    threads: 4,
    arrows: 3,
    onArrowsChange: () => {},
    onPreview: () => {},
    lines: [
      {
        rank: 1,
        depth: 22,
        score: { cp: 34 },
        pv: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6'],
      },
      {
        rank: 2,
        depth: 22,
        score: { cp: 28 },
        pv: ['d2d4', 'd7d5', 'c2c4', 'e7e6'],
      },
    ],
  },
  decorators: [
    (Story) => (
      <div className="max-w-96">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof EnginePanel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Lines: Story = {};
export const Starting: Story = { args: { lines: [] } };
export const GameOver: Story = { args: { lines: [], end: 'checkmate' } };
export const Failed: Story = {
  args: { lines: [], error: "The engine couldn't start" },
};

export const Bars: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex h-40 gap-4">
        <EvalBar score={{ cp: 34 }} />
        <EvalBar score={{ cp: -250 }} />
        <EvalBar score={{ mate: 3 }} />
        <EvalBar />
      </div>
      <EvalBar score={{ cp: 120 }} direction="horizontal" />
    </div>
  ),
};
