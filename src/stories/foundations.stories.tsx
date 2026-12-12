import type { Meta, StoryObj } from '@storybook/tanstack-react';

import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Tag } from '@/components/ui/tag';

const meta = {
  title: 'Foundations',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type Swatch = { token: string; use: string; text?: boolean };

const GROUPS: { title: string; swatches: Swatch[] }[] = [
  {
    title: 'Grounds and lines',
    swatches: [
      { token: 'bg', use: 'App canvas' },
      { token: 'surface', use: 'Nav, tab bar' },
      { token: 'card', use: 'Cards, panels, inputs' },
      { token: 'paper', use: 'Reader column' },
      { token: 'raised', use: 'Secondary buttons' },
      { token: 'selection', use: 'Active nav, selected row' },
      { token: 'line-soft', use: 'Row separators' },
      { token: 'line', use: 'Card borders' },
      { token: 'line-strong', use: 'Inputs, buttons' },
      { token: 'dash', use: 'Dashed drop zones' },
    ],
  },
  {
    title: 'Text',
    swatches: [
      { token: 'text', use: 'Primary text', text: true },
      { token: 'text-dim', use: 'Secondary text', text: true },
      { token: 'muted', use: 'Meta, labels', text: true },
      { token: 'faint', use: 'Non-text only' },
    ],
  },
  {
    title: 'Action and status',
    swatches: [
      {
        token: 'accent',
        use: 'Primary action, current move, focus',
        text: true,
      },
      { token: 'accent-hover', use: 'Hover', text: true },
      { token: 'ok', use: 'Legal, finished', text: true },
      { token: 'error', use: 'Unreadable, blunder', text: true },
      { token: 'info', use: 'Variations, engine flags', text: true },
    ],
  },
  {
    title: 'Board',
    swatches: [
      { token: 'board-light', use: 'Light squares' },
      { token: 'board-dark', use: 'Dark squares' },
      { token: 'piece-outline', use: 'White piece stroke' },
      { token: 'eval-white', use: 'Eval bar, White' },
      { token: 'eval-black', use: 'Eval bar, Black' },
    ],
  },
];

export const Colours: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {GROUPS.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 overline text-muted-foreground">{group.title}</h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
            {group.swatches.map(({ token, use, text }) => (
              <li
                key={token}
                className="overflow-hidden rounded-md border border-line bg-card"
              >
                <div
                  className="flex h-14 items-center px-3 font-serif text-[20px] font-semibold"
                  style={
                    text
                      ? { color: `var(--${token})` }
                      : { background: `var(--${token})` }
                  }
                >
                  {text ? 'Aa' : null}
                </div>
                <div className="border-t border-line-soft px-3 py-2">
                  <p className="font-mono text-data font-medium">{token}</p>
                  <p className="text-meta text-muted-foreground">{use}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  ),
};

export const Typography: Story = {
  render: () => (
    <div className="flex max-w-2xl flex-col gap-5">
      <div>
        <p className="font-serif text-display font-semibold">
          Display · serif 28
        </p>
        <p className="text-meta text-muted-foreground">
          Screen titles, big counts
        </p>
      </div>
      <div>
        <p className="font-serif text-book-title font-semibold">
          Book title · serif 22
        </p>
        <p className="text-meta text-muted-foreground">
          Example headings, book names
        </p>
      </div>
      <p className="font-serif text-book">
        Book body, serif 16.5 on 1.75. After{' '}
        <span className="font-mono text-notation font-semibold">6.Be3</span>{' '}
        White prepares f3 and Qd2: moves stay monospace even inside serif text.
      </p>
      <p className="text-title font-semibold">Title · sans 17</p>
      <p className="text-body">
        Body · sans 13.5. Everything else in the interface.
      </p>
      <p className="text-meta text-muted-foreground">
        Meta · sans 12. Captions, hints.
      </p>
      <p className="overline text-muted-foreground">
        Overline · continue reading
      </p>
      <p className="font-mono text-notation font-semibold">
        1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6
      </p>
      <p className="font-mono text-data font-medium text-dim tabular-nums">
        +0.34 · depth 18 · p. 87
      </p>
    </div>
  ),
};

export const Buttons: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary">Keep reading</Button>
        <Button variant="secondary">Paste moves</Button>
        <Button variant="ghost">Skip</Button>
        <Button variant="link">Open in Lichess</Button>
        <Button variant="danger">Delete note</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" size="lg">
          Save position
        </Button>
        <Button size="sm">Back to main line</Button>
        <Button variant="secondary" disabled>
          Disabled
        </Button>
      </div>
    </div>
  ),
};

export const CardsAndTags: Story = {
  render: () => (
    <div className="grid max-w-3xl gap-[18px] md:grid-cols-2">
      <Card>
        <CardHeader title="Recently saved" meta="3 notes" />
        <CardBody className="flex flex-wrap gap-1.5">
          <Tag>openings</Tag>
          <Tag tone="highlight">najdorf</Tag>
          <Tag tone="mistake">mistake</Tag>
        </CardBody>
      </Card>
      <Card variant="dashed" className="p-4">
        <p className="font-semibold">Connect your games</p>
        <p className="text-meta text-muted-foreground">
          Optional. Lichess or Chess.com.
        </p>
      </Card>
    </div>
  ),
};
