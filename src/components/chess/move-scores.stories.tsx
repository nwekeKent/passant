import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { MoveScores } from './move-scores';

const meta = {
  title: 'Chess/MoveScores',
  component: MoveScores,
  args: {
    player: 'Rival',
    number: '1…',
    onPlay: () => {},
    moves: [
      { san: 'c5', games: 62, won: 30, drawn: 6, lost: 26 },
      { san: 'e5', games: 14, won: 3, drawn: 1, lost: 10 },
      { san: 'e6', games: 2, won: 0, drawn: 0, lost: 2 },
      // Still being played.
      { san: 'd5', games: 1, won: 0, drawn: 0, lost: 0 },
    ],
  },
  decorators: [
    (Story) => (
      <div className="max-w-[400px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MoveScores>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AfterE4: Story = {};
