import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { GuessPrompt } from './guess-prompt';

const meta = {
  title: 'Chess/GuessPrompt',
  component: GuessPrompt,
  args: { score: { right: 0, asked: 0 }, onReveal: () => {} },
} satisfies Meta<typeof GuessPrompt>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Asking: Story = { args: { side: 'black' } };
export const Right: Story = {
  args: {
    side: 'white',
    score: { right: 7, asked: 10 },
    outcome: { right: true, book: { ply: 12, san: 'e5' }, tried: 'e5' },
  },
};
export const Wrong: Story = {
  args: {
    side: 'white',
    score: { right: 7, asked: 11 },
    outcome: { right: false, book: { ply: 12, san: 'e5' }, tried: 'e6' },
    onLook: () => {},
  },
};
