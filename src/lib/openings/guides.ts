/**
 * Short guides to popular openings (S5), written for Passant. Moves are
 * checked by openings.test.ts. Text in braces is about the move before it.
 */
export type GuideText = {
  id: string;
  name: string;
  /** Names in Lichess's list that belong here, for "more lines". */
  families: string[];
  /** Who chooses this opening, so whose side to learn first. */
  side: 'white' | 'black';
  /** How many moves into the first line its usual position is. */
  board: number;
  intro: string;
  white: string;
  black: string;
  watchFor: string;
  lines: { name: string; moves: string }[];
};

export const GUIDES: GuideText[] = [
  {
    id: 'italian-game',
    name: 'Italian Game',
    families: ['Italian Game'],
    side: 'white',
    board: 5,
    intro:
      'White brings out a knight and a bishop and looks at f7, the square only the king protects. It can turn into a slow game or a very sharp one.',
    white:
      'Castle early, then build up with c3 and d4. In the quiet lines, a knight goes from b1 to d2, f1 and g3, close to the black king.',
    black:
      'Develop quickly and hit e4. Getting in ...d5 safely usually solves every problem.',
    watchFor:
      "White's knight going to g5 early. Together with the bishop it attacks f7 twice, so know your answer before you play ...Nf6.",
    lines: [
      {
        name: 'Quiet Italian',
        moves:
          'e4 e5 Nf3 {Attacks the e5 pawn.} Nc6 Bc4 {Points at f7.} Bc5 c3 {Prepares d4, and gives the bishop a way back.} Nf6 d3 {Protects e4 and keeps d4 for later.} d6 O-O O-O Re1 a6 {Makes room for the bishop on a7.} Bb3 Ba7 h3 {Keeps a black piece out of g4.} h6',
      },
      {
        name: 'Opening the centre',
        moves:
          'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 {Takes the centre straight away.} exd4 cxd4 Bb4+ {The check wins time before the pawns roll forward.} Bd2 Bxd2+ Nbxd2 d5 {Breaks up the centre. Without this, White is simply better.} exd5 Nxd5 Qb3 {Attacks the knight and b7.} Nce7 O-O O-O {White has an isolated pawn on d4 and free piece play in return.}',
      },
      {
        name: 'Two Knights, quiet',
        moves:
          'e4 e5 Nf3 Nc6 Bc4 Nf6 {Attacks e4 instead of copying White.} d3 {Protects e4. The game stays calm.} Be7 O-O O-O Re1 d6 a4 {Gains space, and makes a square on a2 for the bishop.}',
      },
      {
        name: 'Two Knights, knight to g5',
        moves:
          'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 {Two pieces now attack f7.} d5 {Closes the bishop out.} exd5 Na5 {Taking on d5 with the knight lets White sacrifice on f7.} Bb5+ c6 dxc6 bxc6 Be2 h6 {White is a pawn up. Black has quicker development for it.} Nf3 e4 Ne5',
      },
    ],
  },
  {
    id: 'ruy-lopez',
    name: 'Ruy Lopez',
    families: ['Ruy Lopez'],
    side: 'white',
    board: 5,
    intro:
      'White puts the question to the knight that protects e5. It is one of the oldest openings, and still one of the most played at the top.',
    white:
      'Keep the tension, castle, and play c3 and d4 with everything ready. Space and patience matter more than quick threats.',
    black:
      'Hold e5, get castled, and gain room on the queenside with ...a6, ...b5 and ...c5.',
    watchFor:
      "White can't safely win the e5 pawn on move 5 of the Exchange line: Nxe5 runs into ...Qd4, which attacks the knight and e4.",
    lines: [
      {
        name: 'Closed',
        moves:
          "e4 e5 Nf3 Nc6 Bb5 {Attacks the knight that protects e5.} a6 Ba4 Nf6 O-O {The e4 pawn can be taken, but White gets it back.} Be7 Re1 {Protects e4, so there's now a real threat to take on c6 and e5.} b5 Bb3 d6 c3 {Prepares d4, and a home on c2 for the bishop.} O-O h3 {Stops ...Bg4 before playing d4.} Na5 {Chases the bishop and frees the c-pawn.} Bc2 c5 d4 Qc7 {Protects e5 once more.}",
      },
      {
        name: 'Berlin',
        moves:
          'e4 e5 Nf3 Nc6 Bb5 Nf6 {Attacks e4 at once.} O-O Nxe4 d4 {Opens the centre rather than rushing to win the pawn back.} Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8 {The queens are off. Black can no longer castle but has two bishops.} Nc3 Ke8 h3 {Prepares g4, to push the knight away.}',
      },
      {
        name: 'Open',
        moves:
          'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 {Takes the pawn to get active pieces, not to keep it.} d4 b5 Bb3 d5 dxe5 Be6 {Black has a strong knight; White has the e5 pawn and play against d5.} c3 Bc5 Nbd2 {Asks the knight on e4 what it wants to do.} O-O Bc2',
      },
      {
        name: 'Exchange',
        moves:
          'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 {Gives up a bishop to damage the pawns.} dxc6 O-O {Now e5 really is attacked.} f6 d4 exd4 Nxd4 c5 Nb3 Qxd1 Rxd1 {With pieces off, White has the better pawns and Black has two bishops.}',
      },
    ],
  },
  {
    id: 'scotch-game',
    name: 'Scotch Game',
    families: ['Scotch Game'],
    side: 'white',
    board: 5,
    intro:
      'White opens the centre on move 3. There is less to learn than in the Ruy Lopez, and the pieces come out fast.',
    white:
      'Use the extra space in the centre. Be ready to swap on c6 and push e5 when it gains time.',
    black:
      'Attack d4 and e4 at once. The doubled c-pawns you often get are fine: they help control the centre.',
    watchFor:
      'The black queen coming to f6. With the bishop on c5 it attacks f2 as well as the knight on d4.',
    lines: [
      {
        name: 'Mieses',
        moves:
          'e4 e5 Nf3 Nc6 d4 {Opens the centre straight away.} exd4 Nxd4 Nf6 Nxc6 bxc6 e5 {Chases the knight.} Qe7 {Pins the pawn to the king for a moment.} Qe2 Nd5 c4 Ba6 {Pins the c-pawn against the queen.} b3 {Holds c4.} g6',
      },
      {
        name: 'Classical, bishop to e3',
        moves:
          'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 {Attacks the knight.} Be3 {Protects it, and sets up a discovered attack on the bishop.} Qf6 c3 Nge7 Bc4 Ne5 {Chases the bishop.} Be2 Qg6 {Attacks e4 and g2.} O-O {Development comes first: White lets e4 hang.}',
      },
      {
        name: 'Classical, swap on c6',
        moves:
          'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Nxc6 Qf6 {Threatens mate on f2 before taking back.} Qf3 {Stops the mate and offers a swap of queens.}',
      },
      {
        name: 'Four Knights',
        moves:
          'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nc3 Bb4 {Pins the knight, so e4 is attacked.} Nxc6 bxc6 Bd3 {Protects e4.} d5 exd5 cxd5 O-O O-O Bg5 {Another pin, this time against the black queen.} c6 Qf3',
      },
    ],
  },
  {
    id: 'sicilian-defense',
    name: 'Sicilian Defense',
    families: ['Sicilian Defense'],
    side: 'black',
    board: 2,
    intro:
      "Black fights for d4 with the c-pawn, so the two sides' pawns don't match from the first move. It leads to unbalanced games where both sides can win.",
    white:
      'Open the centre with d4 and use the lead in development. Often White attacks the king while Black plays on the other side.',
    black:
      'Use the half-open c-file and the extra centre pawn. If ...d5 ever works, Black is usually doing well.',
    watchFor:
      'Sacrifices on e6, d5 and b5 while the black king is still in the middle. In the sharp lines, being one move late can lose.',
    lines: [
      {
        name: 'Najdorf',
        moves:
          'e4 c5 {Fights for d4 from the side.} Nf3 d6 d4 cxd4 {A side pawn for a centre pawn, and the c-file opens.} Nxd4 Nf6 Nc3 a6 {Keeps pieces out of b5, and prepares ...e5 or ...b5.} Be2 e5 Nb3 Be7 O-O O-O Be3 Be6 {Watches d5, the square White wants.}',
      },
      {
        name: 'Dragon',
        moves:
          'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 {The bishop will look down the long diagonal.} Be3 Bg7 f3 {Holds e4 and keeps a knight out of g4.} O-O Qd2 Nc6 Bc4 {Stops ...d5.} Bd7 O-O-O {The kings are on opposite sides, so both attack.} Rc8 Bb3 Ne5 {Heads for c4.}',
      },
      {
        name: 'Sveshnikov',
        moves:
          'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 {Gains time, but gives up control of d5.} Ndb5 d6 {Stops the knight from landing on d6.} Bg5 a6 Na3 b5 {Threatens ...b4, hitting both knights.} Nd5 Be7 Bxf6 Bxf6 c3 {Opens a way back for the knight on a3.} O-O',
      },
      {
        name: 'Alapin',
        moves:
          "e4 c5 c3 {Wants to take back on d4 with a pawn.} Nf6 {Hits e4, now that a knight can't protect it from c3.} e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 {Breaks up the centre before it settles.} Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7",
      },
    ],
  },
  {
    id: 'french-defense',
    name: 'French Defense',
    families: ['French Defense'],
    side: 'black',
    board: 2,
    intro:
      'Black lets White have the centre, then attacks it with ...d5 and ...c5. It is solid, and the plans stay the same from game to game.',
    white:
      "Use the extra space. When the pawn is on e5, it points at the black king's side, so that's where to attack.",
    black:
      "Hit the base of White's pawn chain on d4 with ...c5, ...Nc6 and ...Qb6, and later its head with ...f6.",
    watchFor:
      "The bishop on c8. It's shut in by its own pawn on e6, so always think about how it will get out.",
    lines: [
      {
        name: 'Winawer',
        moves:
          'e4 e6 d4 d5 Nc3 Bb4 {Pins the knight, so e4 is in danger.} e5 c5 {Attacks d4, as nearly always in the French.} a3 Bxc3+ bxc3 Ne7 Qg4 {Goes for g7, which the missing bishop used to guard.} Qc7 {Gives up the kingside pawns to break the centre.} Qxg7 Rg8 Qxh7 cxd4 Ne2 Nbc6',
      },
      {
        name: 'Classical',
        moves:
          'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 {Supports e5.} c5 Nf3 Nc6 Be3 {Supports d4.} cxd4 Nxd4 Bc5 Qd2 O-O O-O-O {The kings are on opposite sides.} a6 {Prepares ...b5.}',
      },
      {
        name: 'Advance',
        moves:
          'e4 e6 d4 d5 e5 c5 c3 {Keeps the chain together.} Nc6 Nf3 Qb6 {Prepares to hit d4 a third time, and looks at b2.} a3 Nh6 {On its way to f5, where it attacks d4 again.} b4 cxd4 cxd4 Nf5 Bb2 Bd7',
      },
      {
        name: 'Tarrasch',
        moves:
          "e4 e6 d4 d5 Nd2 {Avoids the pin on b4, but doesn't attack d5.} Nf6 e5 Nfd7 Bd3 c5 c3 Nc6 Ne2 {Leaves f3 for the other knight.} cxd4 cxd4 f6 {Hits the head of the chain as well.} exf6 Nxf6 Nf3 Bd6 O-O O-O {Black has active pieces; White plays against e6.}",
      },
    ],
  },
  {
    id: 'caro-kann-defense',
    name: 'Caro-Kann Defense',
    families: ['Caro-Kann Defense'],
    side: 'black',
    board: 2,
    intro:
      'Black supports ...d5 with the c-pawn, so the bishop on c8 can come out. It is sturdy and gives few targets.',
    white:
      'Take space and chase the light-squared bishop. Try to make the extra room count before Black is comfortable.',
    black:
      'Get the bishop out before playing ...e6, finish developing, then strike with ...c5.',
    watchFor:
      "The bishop getting trapped. Once it's on g6 and White plays h4, it needs a square on h7.",
    lines: [
      {
        name: 'Classical',
        moves:
          'e4 c6 {Prepares ...d5 without shutting in the bishop.} d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 {Threatens h5, trapping the bishop.} h6 Nf3 Nd7 {Keeps the knight out of e5.} h5 Bh7 Bd3 Bxd3 Qxd3 e6',
      },
      {
        name: 'Advance',
        moves:
          'e4 c6 d4 d5 e5 Bf5 {Out before ...e6 closes the door.} Nf3 e6 Be2 c5 {A second move with this pawn, but d4 has to be attacked.} Be3 cxd4 Nxd4 Ne7 O-O Nbc6',
      },
      {
        name: 'Exchange',
        moves:
          'e4 c6 d4 d5 exd5 cxd5 Bd3 {Takes f5 away from the bishop.} Nc6 c3 Nf6 Bf4 Bg4 {The other way out.} Qb3 {Looks at b7, now that the bishop has left.} Qd7 Nd2 e6',
      },
      {
        name: 'Panov Attack',
        moves:
          "e4 c6 d4 d5 exd5 cxd5 c4 {Attacks d5, and turns the game into one like the Queen's Gambit.} Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5 {White will have an isolated pawn on d4. Black wants to stop it on d5.} Bd3 Nc6 O-O O-O",
      },
    ],
  },
  {
    id: 'queens-gambit',
    name: "Queen's Gambit",
    families: [
      "Queen's Gambit",
      "Queen's Gambit Declined",
      "Queen's Gambit Accepted",
      'Tarrasch Defense',
    ],
    side: 'white',
    board: 3,
    intro:
      "White offers the c-pawn to pull Black's pawn away from d5. It isn't a real gambit: Black can't easily keep the extra pawn.",
    white:
      'Press on d5, develop behind it, and use the c-file. In the Exchange line, push pawns on the queenside or play for e4.',
    black:
      'Hold d5 or give it up for quick development, then free the game with ...c5.',
    watchFor:
      'Trying to hold the c4 pawn with ...b5. White breaks it up with a4, and it often costs more than the pawn was worth.',
    lines: [
      {
        name: 'Declined, Exchange',
        moves:
          'd4 d5 c4 {Attacks d5 from the side.} e6 Nc3 Nf6 cxd5 {Fixes the pawns, so both sides know their plans.} exd5 Bg5 c6 e3 Be7 Bd3 O-O Qc2 {Looks at h7 with the bishop.} Nbd7 Nf3 Re8 O-O',
      },
      {
        name: 'Declined, bishop to f4',
        moves:
          'd4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 {Out before e3 shuts it in.} O-O e3 c5 {The freeing move. Waiting leaves Black cramped.} dxc5 Bxc5 Qc2 Nc6 a3 {Keeps pieces out of b4.}',
      },
      {
        name: 'Accepted',
        moves:
          "d4 d5 c4 dxc4 {Gives up the centre to develop easily.} Nf3 {Stops ...e5.} Nf6 e3 e6 Bxc4 c5 {Attacks the centre at once.} O-O a6 {Prepares ...b5.} Bb3 {Steps back first, so ...b5 doesn't gain time.} Nc6",
      },
      {
        name: 'Tarrasch',
        moves:
          'd4 d5 c4 e6 Nc3 c5 {Takes an isolated pawn in return for active pieces.} cxd5 exd5 Nf3 Nc6 g3 {The bishop will press on d5 from g2.} Nf6 Bg2 Be7 O-O O-O Bg5 cxd4 Nxd4 h6 Be3',
      },
    ],
  },
  {
    id: 'slav-defense',
    name: 'Slav Defense',
    families: ['Slav Defense', 'Semi-Slav Defense'],
    side: 'black',
    board: 4,
    intro:
      "Black protects d5 with the c-pawn and keeps the way open for the bishop on c8. It's one of the most solid answers to the Queen's Gambit.",
    white:
      'Aim for e4, or go after the light-squared bishop when it comes out.',
    black:
      'Take on c4 at the right moment, develop the bishop to f5, and only then play ...e6.',
    watchFor:
      'Bringing the bishop to f5 too early. Qb3 attacks both b7 and d5, so know when you can afford it.',
    lines: [
      {
        name: 'Main line',
        moves:
          'd4 d5 c4 c6 {Protects d5 and leaves the bishop free.} Nf3 Nf6 Nc3 dxc4 {Now ...b5 is a threat, to keep the pawn.} a4 {Stops ...b5, but weakens b4.} Bf5 {Makes e4 harder to play.} e3 e6 Bxc4 Bb4 {Uses the square a4 gave away.} O-O O-O Qe2 {Prepares e4.} Nbd7',
      },
      {
        name: 'Quiet line',
        moves:
          'd4 d5 c4 c6 Nf3 Nf6 e3 Bf5 {White has shut in a bishop; Black gets one out.} Nc3 e6 Nh4 {Goes after the bishop.} Bg6 Nxg6 hxg6 {Black has no weaknesses, and the h-file for the rook.}',
      },
      {
        name: 'Exchange',
        moves:
          'd4 d5 c4 c6 cxd5 cxd5 {The position is symmetrical, and often drawn.} Nc3 Nf6 Nf3 Nc6 Bf4 Bf5 {Copying is fine here.} e3 e6 Bd3 Bxd3 Qxd3 Bd6',
      },
      {
        name: 'Semi-Slav, Meran',
        moves:
          'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 {Very solid, but the bishop on c8 has to wait.} e3 Nbd7 Bd3 dxc4 {Waits until the bishop has moved, so it has to move twice.} Bxc4 b5 Bd3 Bb7 {The bishop finds another diagonal. Next comes ...c5.} O-O',
      },
    ],
  },
  {
    id: 'london-system',
    name: 'London System',
    families: ['London System'],
    side: 'white',
    board: 3,
    intro:
      'White sets up the same way against almost everything: pawns on d4, e3 and c3, with the bishop outside them on f4. Easy to learn, and hard to break down.',
    white:
      'Build the triangle, put a knight on e5 and a bishop on d3, and go for the king if Black castles short.',
    black:
      "Don't just develop. Play ...c5 early and look at b2 with the queen, as the bishop no longer guards it.",
    watchFor: '...Qb6. Have an answer ready: Qb3 is usually a good one.',
    lines: [
      {
        name: 'Main line',
        moves:
          'd4 d5 Bf4 {Out before e3 shuts it in.} Nf6 e3 c5 c3 {The triangle: c3, d4 and e3.} Nc6 Nd2 e6 Ngf3 Bd6 Bg3 {Lets Black do the swapping, which would open the h-file.} O-O Bd3 b6',
      },
      {
        name: 'Queen to b6',
        moves:
          'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 Qb6 {Attacks b2, which the bishop has left.} Qb3 {Protects b2 and offers to swap queens.}',
      },
      {
        name: "Against a King's Indian set-up",
        moves:
          "d4 Nf6 Nf3 g6 Bf4 Bg7 e3 O-O Be2 d6 h3 {Makes a square on h2, so the bishop can't be chased and swapped.}",
      },
      {
        name: 'Black copies the bishop',
        moves:
          'd4 d5 Bf4 Nf6 e3 Bf5 c4 {The bishop has left b7, so White changes plan: attack d5, with Qb3 to come.} e6 Nc3',
      },
    ],
  },
  {
    id: 'kings-indian-defense',
    name: "King's Indian Defense",
    families: ["King's Indian Defense"],
    side: 'black',
    board: 6,
    intro:
      'Black lets White build a big centre, castles, and then attacks it. The closed lines become a race: White on the queenside, Black against the king.',
    white:
      'Use the space. With the centre closed, push c5 and open lines on the queenside.',
    black:
      'Play ...e5 or ...c5. If White answers with d5, move the knight from f6 and push ...f5.',
    watchFor:
      "Being too slow. In the closed lines White's play is easier, so your attack on the king has to be in time.",
    lines: [
      {
        name: 'Classical',
        moves:
          'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 {Stops e5.} Nf3 O-O Be2 e5 {Attacks d4. Winning the pawn does White no good: Black gets it back.} O-O Nc6 d5 Ne7 {The centre is closed, so play moves to the sides.} Ne1 {Heads for d3, and lets f3 be played.} Nd7 {Clears the way for ...f5.}',
      },
      {
        name: 'Sämisch',
        moves:
          'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 {Holds e4 firmly and prepares Be3.} O-O Be3 c5 {Offers a pawn to open the long diagonal.} Nge2 Nc6',
      },
      {
        name: 'Fianchetto',
        moves:
          'd4 Nf6 c4 g6 Nf3 Bg7 g3 {A careful set-up that keeps the king safe.} O-O Bg2 d6 O-O Nbd7 Nc3 e5 e4 c6 {Gives the queen a way to b6 or a5.} h3',
      },
      {
        name: 'Four Pawns Attack',
        moves:
          'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 {The biggest centre there is, but it takes time.} O-O Nf3 c5 {Attack it before it moves.} d5 e6 Be2 exd5 cxd5 Re8 {Presses on e4.}',
      },
    ],
  },
  {
    id: 'nimzo-indian-defense',
    name: 'Nimzo-Indian Defense',
    families: ['Nimzo-Indian Defense'],
    side: 'black',
    board: 6,
    intro:
      'Black pins the knight on c3 to stop e4, and is ready to give up the bishop for it. It is one of the most respected answers to d4.',
    white: 'Use the two bishops if you get them, and try to get e4 in.',
    black:
      'Control e4. If White ends up with doubled c-pawns, block them and attack c4.',
    watchFor:
      'Giving up the bishop for nothing. Wait for a3, unless taking at once damages the pawns or wins time.',
    lines: [
      {
        name: 'Rubinstein',
        moves:
          "d4 Nf6 c4 e6 Nc3 Bb4 {Pins the knight, so White can't play e4.} e3 O-O Bd3 d5 Nf3 c5 {Presses on the centre from both sides.} O-O Nc6 a3 Bxc3 bxc3 dxc4 {Waits until the bishop has moved, so it has to move twice.} Bxc4 Qc7",
      },
      {
        name: 'Classical, queen to c2',
        moves:
          'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 {Avoids doubled pawns and supports e4.} O-O a3 Bxc3+ Qxc3 {White has two bishops. Black has quicker development.} b6 Bg5 Bb7 {Takes control of e4.}',
      },
      {
        name: 'Pawn to f3',
        moves:
          'd4 Nf6 c4 e6 Nc3 Bb4 f3 {Plans e4 directly.} d5 {Stops it.} a3 Bxc3+ bxc3 c5 cxd5 Nxd5 {Attacks c3, and uses the time f3 took.}',
      },
      {
        name: 'Knight to f3',
        moves:
          'd4 Nf6 c4 e6 Nc3 Bb4 Nf3 b6 {The bishop will guard e4 from b7.} Bg5 Bb7 e3 h6 Bh4',
      },
    ],
  },
  {
    id: 'english-opening',
    name: 'English Opening',
    families: ['English Opening'],
    side: 'white',
    board: 1,
    intro:
      'White takes hold of d5 from the side and keeps the centre pawns back. It can turn into many other openings, so understanding helps more than memory.',
    white:
      'Put the bishop on g2, press on the long diagonal, and gain space on the queenside.',
    black: 'Take the centre with ...e5 or ...d5, or copy White with ...c5.',
    watchFor:
      'Playing it on autopilot. Black can build a big centre if you never challenge it.',
    lines: [
      {
        name: 'Reversed Sicilian',
        moves:
          "c4 {Controls d5.} e5 Nc3 Nf6 Nf3 Nc6 g3 d5 {A Sicilian with the colours swapped, and White a move ahead.} cxd5 Nxd5 Bg2 Nb6 {Steps off the bishop's diagonal before it becomes a problem.} O-O Be7 d3 O-O",
      },
      {
        name: 'Four Knights, bishop to b4',
        moves:
          'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 Bb4 {Wants to swap off a piece that controls d5.} Bg2 O-O O-O e4 Ng5 {Attacks e4.} Bxc3 bxc3 Re8 f3 {Breaks up the pawn that cramps White.}',
      },
      {
        name: 'Symmetrical',
        moves:
          'c4 c5 Nf3 Nf6 Nc3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nc7 {Keeps pieces on and prepares ...e5.} O-O e5 {A strong grip on d4, but d5 is now weaker.} d3 Be7',
      },
      {
        name: 'Mikenas',
        moves:
          'c4 Nf6 Nc3 e6 e4 {Takes the centre, and threatens e5.} d5 e5 d4 {Counter-attacks instead of moving the knight.} exf6 dxc3 bxc3 Qxf6 d4 {White has a broad centre; Black has no weak pawns.}',
      },
    ],
  },
];
