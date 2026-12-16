import type { Meta, StoryObj } from '@storybook/tanstack-react';

import type { OpenEpub } from '@/lib/epub/open';

import { EpubSection } from './epub-section';

const epub: OpenEpub = {
  info: { format: 'epub', pageCount: 2, chapters: [] },
  section: async (page) =>
    page === 2
      ? []
      : [
          { tag: 'h1', children: ['The passed pawn'] },
          {
            tag: 'p',
            children: [
              'White has a ',
              { tag: 'em', children: ['protected'] },
              ' passed pawn after ',
              { tag: 'strong', children: ['24.d6 Rd8 25.c5'] },
              '.',
            ],
          },
          { tag: 'blockquote', children: ['A passed pawn must be pushed.'] },
          {
            tag: 'table',
            children: [
              {
                tag: 'tbody',
                children: [
                  {
                    tag: 'tr',
                    children: [
                      { tag: 'th', children: ['Line'] },
                      { tag: 'th', children: ['Moves'] },
                    ],
                  },
                  {
                    tag: 'tr',
                    children: [
                      { tag: 'td', children: ['1'] },
                      { tag: 'td', children: ['1.e4 e5'] },
                    ],
                  },
                ],
              },
            ],
          },
        ],
  image: async () => undefined,
};

const meta = {
  title: 'Books/EpubSection',
  component: EpubSection,
  args: { epub, page: 1, fontSize: 16.5 },
} satisfies Meta<typeof EpubSection>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Chapter: Story = {};
export const LargeText: Story = { args: { fontSize: 20 } };
export const Empty: Story = { args: { page: 2 } };
