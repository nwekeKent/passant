import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { mainLine, pathTo } from '@/lib/chess/move-tree';
import type { BookNode } from '@/lib/epub/content';
import { placeText } from '@/lib/epub/text';
import { readSection } from '@/lib/parser/section';

import { EpubSection } from './epub-section';

const chapter: BookNode[] = [
  { tag: 'h1', children: ['The Italian Game'] },
  {
    tag: 'p',
    children: [
      { tag: 'strong', children: ['1.e4 e5 2.Nf3 Nc6 3.Bc4'] },
      ' aims at f7. Now ',
      { tag: 'strong', children: ['3...Bc5'] },
      ' (or 3...Nf6 4.d3) and White can castle or play c3. ',
      { tag: 'strong', children: ['4.c3 Nf6 5.d9 exd4'] },
      '.',
    ],
  },
  { tag: 'blockquote', children: ['Develop before you attack.'] },
  {
    tag: 'table',
    children: [
      {
        tag: 'tbody',
        children: [
          {
            tag: 'tr',
            children: [
              { tag: 'th', children: ['Idea'] },
              { tag: 'td', children: ['Pressure on f7'] },
            ],
          },
        ],
      },
    ],
  },
];
const section = placeText(chapter);
const found = readSection(section.text, section.headings);
const [example] = found;
const line = mainLine(example.tree);
const at = line[4].id;
const place = {
  example,
  currentId: at,
  played: new Set(pathTo(example.tree, at).map((n) => n.id)),
};

const meta = {
  title: 'Books/EpubSection',
  component: EpubSection,
  args: {
    epub: { image: async () => undefined },
    nodes: section.nodes,
    found,
    fontSize: 16.5,
    onMove: () => {},
    onProblem: () => {},
    onHint: () => {},
  },
} satisfies Meta<typeof EpubSection>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Chapter: Story = { args: { place } };
export const Guessing: Story = {
  args: { place: { ...place, hidden: line[5] } },
};
export const LargeText: Story = { args: { fontSize: 20 } };
export const Empty: Story = { args: { nodes: [], found: [] } };
