import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/tanstack-react';

import type { Chapter } from '@/lib/db';

import { ReaderToolbar } from './reader-toolbar';

const chapters = ['Openings', 'Middlegames', 'Endings'].map(
  (title, order): Chapter => ({
    id: order + 1,
    bookId: 1,
    order,
    title,
    page: order * 40 + 1,
    parseState: 'ready',
    issues: 0,
  }),
);

function Demo({ unit }: { unit: string }) {
  const [page, setPage] = useState(42);
  return (
    <ReaderToolbar
      unit={unit}
      page={page}
      pageCount={120}
      chapters={chapters}
      onPage={setPage}
      onLarger={() => {}}
    />
  );
}

const meta = {
  title: 'Books/ReaderToolbar',
  component: Demo,
} satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Pdf: Story = { args: { unit: 'Page' } };
export const Epub: Story = { args: { unit: 'Section' } };
