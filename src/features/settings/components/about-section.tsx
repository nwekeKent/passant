import { Card, CardBody, CardHeader } from '@/components/ui/card';

const SOURCE = 'https://github.com/nwekeKent/passant';

const PARTS = [
  ['Stockfish', 'GPL-3.0', 'chess engine'],
  ['Chessground and chessops', 'GPL-3.0', 'board and rules, by Lichess'],
  ['Lichess puzzle database', 'CC0', 'the puzzles in Study'],
  ['PDF.js', 'Apache-2.0', 'opening PDF books'],
  ['Phosphor', 'MIT', 'icons'],
  ['Inter, Source Serif 4, IBM Plex Mono', 'OFL-1.1', 'fonts'],
] as const;

export function AboutSection() {
  return (
    <Card>
      <CardHeader
        title="About"
        meta={<span className="font-mono">Version {__APP_VERSION__}</span>}
      />
      <CardBody className="flex flex-col gap-4">
        <p className="text-dim">
          Passant is free software under the GNU General Public License, version
          3. You can read, change and share{' '}
          <a
            href={SOURCE}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-primary underline"
          >
            its source code
          </a>
          .
        </p>
        <ul className="flex flex-col gap-1.5 text-dim">
          {PARTS.map(([name, licence, use]) => (
            <li key={name}>
              <span className="font-medium text-foreground">{name}</span>: {use}{' '}
              ({licence})
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
