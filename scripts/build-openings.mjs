/**
 * Build the opening names a game review uses (G3) and the lines to learn (S5) from Lichess's public list
 * (CC0, https://github.com/lichess-org/chess-openings).
 *
 *   node scripts/build-openings.mjs path/to/folder-with-a.tsv-to-e.tsv
 *
 * Writes public/openings.json, position key → name, and
 * public/opening-lines.json, [code, name, moves]. Every move is checked.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';

const folder = process.argv[2];
if (!folder) throw new Error('Give the folder with a.tsv to e.tsv');

const names = {};
const lines = [];
for (const letter of 'abcde') {
  const text = readFileSync(path.join(folder, `${letter}.tsv`), 'utf8');
  for (const line of text.trim().split('\n').slice(1)) {
    const [code, name, pgn] = line.split('\t');
    const pos = Chess.default();
    const moves = pgn.replace(/\d+\.\s*/g, '').split(/\s+/);
    for (const san of moves) {
      const move = parseSan(pos, san);
      if (!move) throw new Error(`${san} isn't legal in ${name}: ${pgn}`);
      pos.play(move);
    }
    // As positionKey() in src/lib/chess/position-key.ts.
    names[makeFen(pos.toSetup()).split(' ').slice(0, 4).join(' ')] = name;
    lines.push([code, name, moves.join(' ')]);
  }
}
const write = (file, data) =>
  writeFileSync(
    path.join(import.meta.dirname, '../public', file),
    `${JSON.stringify(data)}\n`,
  );
write('openings.json', names);
write('opening-lines.json', lines);
console.log(`${Object.keys(names).length} positions, ${lines.length} lines`);
