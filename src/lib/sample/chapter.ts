import type { BookNode } from '@/lib/epub/content';

/** The sample book (X1). The games are old enough to belong to everyone. */
export const SAMPLE_TITLE = 'Three short attacks';

const h = (tag: 'h1' | 'h2', text: string): BookNode => ({
  tag,
  children: [text],
});

/** `**bold**` marks the main line, as chess books print it. */
const p = (text: string): BookNode => ({
  tag: 'p',
  children: text
    .split('**')
    .map(
      (part, i): BookNode =>
        i % 2 ? { tag: 'strong', children: [part] } : part,
    )
    .filter((part) => part !== ''),
});

export const SAMPLE_CHAPTER: BookNode[] = [
  h('h1', SAMPLE_TITLE),
  p(
    'Every move in this chapter can be pressed, and the board follows. Use the arrow keys to step through a game. Moves in brackets are variations: go into one, then use Back to main line to return.',
  ),
  p(
    'To test yourself, press Guess the move above the text. The rest of the game is then hidden, and you find each move on the board before the book shows it.',
  ),

  h('h2', 'Game 1: a mate without the queen'),
  p(
    'This trap is named after Légal, who played in the cafés of Paris in the eighteenth century.',
  ),
  p(
    '**1.e4 e5 2.Nf3 d6 3.Bc4 Bg4** The bishop pins the knight to the queen. A pin like this feels safe, because if the knight moves, the queen is lost. **4.Nc3 g6** A quiet move, and a mistake. Black needed to develop a piece and watch f7, for example with 4...Nf6 or 4...Nc6.',
  ),
  p(
    '**5.Nxe5** The knight moves anyway. Black should now take it and stay a pawn down (5...dxe5 6.Qxg4), but the queen is hard to resist. **5...Bxd1 6.Bxf7+ Ke7 7.Nd5#**',
  ),
  p(
    'Three minor pieces give mate while the white queen is already off the board. A pin against the queen is only a pin if taking the queen is good.',
  ),

  h('h2', 'Game 2: Morphy at the opera'),
  p(
    'Paul Morphy played this in a box at the Paris opera in 1858, against the Duke of Brunswick and Count Isouard, who chose their moves together.',
  ),
  p(
    '**1.e4 e5 2.Nf3 d6 3.d4 Bg4** Black defends the pawn by pinning its attacker. The simple 3...exd4 was better. **4.dxe5 Bxf3** Black has to give up the bishop, because after 4...dxe5 5.Qxd8+ Kxd8 6.Nxe5 White has won a pawn. **5.Qxf3 dxe5 6.Bc4** White threatens mate on f7. **6...Nf6 7.Qb3** One queen move, two threats: f7 again, and the pawn on b7.',
  ),
  p(
    '**7...Qe7** This guards f7 and leaves b7. White could win the pawn with 8.Qxb7, but then 8...Qb4+ forces the queens off. Morphy prefers to bring out another piece. **8.Nc3 c6 9.Bg5 b5** Black tries to push the bishop back. White answers with a sacrifice. **10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O** Castling develops the rook at once, on the file where the knight is pinned.',
  ),
  p(
    '**12...Rd8 13.Rxd7 Rxd7 14.Rd1** White has given a rook for a knight, and replaces it with the other one. Every white piece is in play. Black’s bishop and rook on the kingside have not moved. **14...Qe6 15.Bxd7+ Nxd7** (If 15...Qxd7 then 16.Qb8+ Ke7 17.Qxe5+ goes on chasing the king.) **16.Qb8+ Nxb8 17.Rd8#**',
  ),
  p(
    'The queen is given up to drag the knight away, and the last two white pieces are enough.',
  ),

  h('h2', 'Game 3: the Immortal Game'),
  p(
    'Adolf Anderssen played this against Lionel Kieseritzky in London in 1851, in a break from a tournament. White gives up a bishop, both rooks and the queen.',
  ),
  p(
    '**1.e4 e5 2.f4 exf4** The King’s Gambit: a pawn for an open file and quick development. **3.Bc4 Qh4+ 4.Kf1** White can no longer castle, but the black queen will soon have to run. **4...b5 5.Bxb5 Nf6 6.Nf3 Qh6 7.d3 Nh5 8.Nh4 Qg5 9.Nf5 c6** The knight on f5 is safe for now, and Black attacks the bishop instead.',
  ),
  p(
    '**10.g4 Nf6 11.Rg1** The first gift. White leaves the bishop and goes after the queen. **11...cxb5 12.h4 Qg6 13.h5 Qg5 14.Qf3** Now White threatens Bxf4, which would leave the queen with nowhere good to go. **14...Ng8 15.Bxf4 Qf6 16.Nc3 Bc5 17.Nd5 Qxb2** Black’s queen goes hunting, far from the king.',
  ),
  p(
    '**18.Bd6 Bxg1 19.e5** A quiet move among the sacrifices. The pawn cuts the black queen off from g7. **19...Qxa1+ 20.Ke2 Na6** Black has both rooks, but White now has a forced win. **21.Nxg7+ Kd8 22.Qf6+ Nxf6 23.Be7#**',
  ),
  p(
    'White’s last three pieces give mate. Count what Black still has, and how much of it ever moved.',
  ),
];
