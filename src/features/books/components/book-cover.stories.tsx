import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { COVER_COLORS } from '@/lib/db';

import { BookCover } from './book-cover';

const meta = { title: 'Books/BookCover' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Colours: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      {Array.from({ length: COVER_COLORS }, (_, i) => (
        <BookCover
          key={i}
          className="w-32"
          book={{
            title: i % 2 ? 'My System' : 'Chess Fundamentals',
            author: i % 2 ? 'Aron Nimzowitsch' : undefined,
            coverColor: i,
            progress: { pct: i * 15 },
          }}
        />
      ))}
    </div>
  ),
};
