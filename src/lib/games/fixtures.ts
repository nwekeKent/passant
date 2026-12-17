/** Games as Lichess sends them, for tests. Invented, not anyone's. */
type Options = {
  id: string;
  white?: string;
  black?: string;
  moves?: string;
  result?: '1-0' | '0-1' | '1/2-1/2';
  at: number;
  speed?: string;
  variant?: string;
  /** As Lichess gives it, one entry for each move. */
  analysis?: object[];
};

export function lichessLine({
  id,
  white = 'Kent',
  black = 'Rival',
  moves = 'e4 c5 Nf3',
  result = '1-0',
  at,
  speed = 'blitz',
  variant = 'standard',
  analysis,
}: Options): string {
  const numbered = moves
    .split(' ')
    .map((san, i) => `${i % 2 ? `${(i + 1) / 2}...` : `${i / 2 + 1}.`} ${san}`)
    .join(' { [%eval 0.2] } ');
  const date = new Date(at).toISOString().slice(0, 10).replaceAll('-', '.');
  return JSON.stringify({
    id,
    variant,
    speed,
    createdAt: at,
    players: {
      white: { user: { name: white } },
      black: { user: { name: black } },
    },
    moves,
    analysis,
    pgn: `[Event "rated ${speed} game"]\n[Site "https://lichess.org/${id}"]\n[Date "${date}"]\n[White "${white}"]\n[Black "${black}"]\n[Result "${result}"]\n[Opening "Sicilian Defense"]\n\n${numbered} ${result}\n\n\n`,
  });
}
