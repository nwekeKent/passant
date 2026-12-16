import { mainLine } from '@/lib/chess/move-tree';

import { parseText } from './parse';
import { readTable, type PlacedWord } from './table';

/** Lay text out as printed: 1 wide and 2 high for each character. */
function place(page: string): PlacedWord[] {
  return page.split('\n').flatMap((line, y) =>
    [...line.matchAll(/\S+/g)].map((m) => ({
      text: m[0],
      left: m.index,
      right: m.index + m[0].length,
      top: y * 2.4,
      bottom: y * 2.4 + 2,
    })),
  );
}

function linesOf(page: string) {
  return readTable(place(page))?.columns.map(({ label, text }) => {
    const { tree, firstProblem } = parseText(text);
    expect(firstProblem).toBeUndefined();
    return `${label}: ${mainLine(tree)
      .map((n) => n.san)
      .join(' ')}`;
  });
}

describe('opening tables', () => {
  it('reads each column as a line, with shared moves from the left', () => {
    const page = `
                 KING'S GAMBIT ACCEPTED
         1 e4 e5 2 f4 exf4 3 Nf3 g5 4 h4 g4
         1            2            3            4
5     Ne5 .......................  Ng5
      Nf6(a)       d6           h6
6     Bc4          Nxg4         Nxf7
      d5           Nf6          Kxf7
7     exd5         Nxf6+        d4 ......... Bc4+
      Bd6          Qxf6         d5           d5
(a) Black can also try 5 . . . Bg7 here.`;
    const stem = 'e4 e5 f4 exf4 Nf3 g5 h4 g4';
    expect(linesOf(page)).toEqual([
      `1: ${stem} Ne5 Nf6 Bc4 d5 exd5 Bd6`,
      `2: ${stem} Ne5 d6 Nxg4 Nf6 Nxf6+ Qxf6`,
      `3: ${stem} Ng5 h6 Nxf7 Kxf7 d4 d5`,
      `4: ${stem} Ng5 h6 Nxf7 Kxf7 Bc4+ d5`,
    ]);
  });

  it("takes White's move from the left when only Black's is new", () => {
    const page = `
1 e4 e5 2 Nf3 Nc6 3 Bb5 a6
       1          2          3
4      Ba4        ...        Bxc6
       Nf6        d6         dxc6
5      O-O        c3         O-O
       Be7        Bd7        f6`;
    const stem = 'e4 e5 Nf3 Nc6 Bb5 a6';
    expect(linesOf(page)).toEqual([
      `1: ${stem} Ba4 Nf6 O-O Be7`,
      `2: ${stem} Ba4 d6 c3 Bd7`,
      `3: ${stem} Bxc6 dxc6 O-O f6`,
    ]);
  });

  it("starts with Black's move when the table does", () => {
    const page = `
1 e4 e5 2 f4
       7          8          9
2   . . . exf4            . . . d5
3   Nf3        Bc4        exd5
    d6         Qh4+       e4
4   d4         Kf1        d3
    g5         d6         Nf6`;
    expect(linesOf(page)).toEqual([
      '7: e4 e5 f4 exf4 Nf3 d6 d4 g5',
      '8: e4 e5 f4 exf4 Bc4 Qh4+ Kf1 d6',
      '9: e4 e5 f4 d5 exd5 e4 d3 Nf6',
    ]);
  });

  it('finds the columns when nothing heads them', () => {
    const page = `
1   e4         d4         c4
    e5         d5         e5
2   Nf3        c4         Nc3
    Nc6        e6         Nf6`;
    expect(linesOf(page)).toEqual([
      '1: e4 e5 Nf3 Nc6',
      '2: d4 d5 c4 e6',
      '3: c4 e5 Nc3 Nf6',
    ]);
  });

  it('leaves a gap in a column for the parser to flag', () => {
    const page = `
       1          2
1   e4         d4
    e5         d5
2   Nf3
    Nc6        e6`;
    const second = readTable(place(page))!.columns[1];
    expect(second.text).toBe('1 d4\nd5\ne6');
    expect(parseText(second.text).firstProblem).toBeDefined();
  });

  it('leaves ordinary text and score sheets alone', () => {
    const prose = `
1 e4 e5 2 Nf3 Nc6 3 Bb5 and now Black has
a choice. After 3 . . . a6 4 Ba4 Nf6 5 O-O
play goes on as usual.`;
    const sheet = `
1    e4      e5
2    Nf3     Nc6
3    Bb5     a6
4    Ba4     Nf6`;
    expect(readTable(place(prose))).toBeUndefined();
    expect(readTable(place(sheet))).toBeUndefined();
    expect(readTable([])).toBeUndefined();
  });
});
