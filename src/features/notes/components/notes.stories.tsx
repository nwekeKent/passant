import type { Meta, StoryObj } from '@storybook/tanstack-react';

import type { NoteWithSource } from '@/lib/db';

import { NoteCard } from './note-card';
import { PositionNotes } from './position-notes';

const note: NoteWithSource = {
  id: 1,
  positionKey: '',
  fen: 'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4',
  title: 'The Spanish question',
  body: 'White must decide:\n\n- **4.Ba4** keeps the tension\n- 4.Bxc6 gives up the *bishop pair*',
  tags: ['openings', 'bishops'],
  shapes: [
    { orig: 'b5', dest: 'c6', brush: 'green' },
    { orig: 'e5', brush: 'red' },
  ],
  bookId: 1,
  createdAt: 0,
  updatedAt: 0,
  source: {
    kind: 'book',
    bookId: 1,
    format: 'pdf',
    title: 'My System',
    detail: 'Example 3, page 87',
    page: 87,
    exampleId: 3,
  },
};
const untitled: NoteWithSource = {
  ...note,
  id: 2,
  title: undefined,
  body: '',
  tags: [],
  shapes: [],
  source: undefined,
};

const meta = { title: 'Notes/Notes' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnAPosition: Story = {
  render: () => <PositionNotes notes={[note, untitled]} />,
};
export const None: Story = { render: () => <PositionNotes notes={[]} /> };
export const Cards: Story = {
  render: () => (
    <div className="grid max-w-md grid-cols-2 gap-4">
      <NoteCard note={note} onEdit={() => {}} />
      <NoteCard note={untitled} onEdit={() => {}} />
    </div>
  ),
};
