import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { MoveToken, type MoveTokenState } from './move-token';

const meta = {
  title: 'Chess/MoveToken',
  component: MoveToken,
  args: { state: 'played', san: 'Be3', number: '6.' },
} satisfies Meta<typeof MoveToken>;
export default meta;
type Story = StoryObj<typeof meta>;

const STATES: MoveTokenState[] = [
  'current',
  'played',
  'ahead',
  'hidden',
  'variation',
  'unreadable',
  'hint',
];

export const States: Story = {
  render: () => (
    <dl className="grid w-fit grid-cols-[auto_auto] gap-x-6 gap-y-2">
      {STATES.map((state) => (
        <div key={state} className="contents">
          <dt className="text-dim">{state}</dt>
          <dd>
            <MoveToken state={state} san="Be3" number="6." />
          </dd>
        </div>
      ))}
      <dt className="text-dim">flagged</dt>
      <dd>
        <MoveToken state="played" san="Be3" number="6." glyphs="?!" flagged />
      </dd>
    </dl>
  ),
};
