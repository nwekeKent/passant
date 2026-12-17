import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { ExplorerPanel, TopGames, type ExplorerSource } from './explorer-panel';
import { MoveScores } from './move-scores';

const meta = {
  title: 'Chess/ExplorerPanel',
  decorators: [
    (Story) => (
      <div className="max-w-[400px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const move = (san: string, won: number, drawn: number, lost: number) => ({
  san,
  games: won + drawn + lost,
  won,
  drawn,
  lost,
  rating: 2400,
});

function Explorer() {
  const [source, setSource] = useState<ExplorerSource>('masters');
  return (
    <ExplorerPanel
      source={source}
      onSourceChange={setSource}
      opening="King's Pawn Game"
      games={1_368_125}
    >
      <MoveScores
        number="1…"
        player={source === 'yours' ? 'You' : undefined}
        onPlay={() => {}}
        moves={[
          move('c5', 194269, 273851, 159166),
          move('e5', 94478, 172904, 65253),
          move('Nh6', 1, 0, 11),
        ]}
      />
      <TopGames
        games={[
          {
            id: 'emJfmbkC',
            white: 'White player',
            black: 'Black player',
            result: '½-½',
            year: 2021,
          },
        ]}
      />
    </ExplorerPanel>
  );
}

export const AfterE4: Story = { render: () => <Explorer /> };
