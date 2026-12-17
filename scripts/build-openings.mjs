/**
 * Build the opening names a game review uses (G3) from Lichess's public list
 * (CC0, https://github.com/lichess-org/chess-openings).
 *
 *   node scripts/build-openings.mjs path/to/folder-with-a.tsv-to-e.tsv
 *
 * Writes public/openings.json: position key → name. Every move is checked.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';

const folder = process.argv[2];
if (!folder) throw new Error('Give the folder with a.tsv to e.tsv');

const names = {};
for (const letter of 'abcde') {
  const text = readFileSync(path.join(folder, `${letter}.tsv`), 'utf8');
  for (const line of text.trim().split('\n').slice(1)) {
    const [, name, pgn] = line.split('\t');
    const pos = Chess.default();
    for (const san of pgn.replace(/\d+\.\s*/g, '').split(/\s+/)) {
      const move = parseSan(pos, san);
      if (!move) throw new Error(`${san} isn't legal in ${name}: ${pgn}`);
      pos.play(move);
    }
    // As positionKey() in src/lib/chess/position-key.ts.
    names[makeFen(pos.toSetup()).split(' ').slice(0, 4).join(' ')] = name;
  }
}
const out = path.join(import.meta.dirname, '../public/openings.json');
writeFileSync(out, `${JSON.stringify(names)}\n`);
console.log(`${Object.keys(names).length} positions`);
