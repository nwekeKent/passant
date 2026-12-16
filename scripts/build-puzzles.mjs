/**
 * Pick the puzzles that ship with the app (P1) from Lichess's public database
 * (CC0, https://database.lichess.org/#puzzles).
 *
 *   node scripts/build-puzzles.mjs path/to/lichess_db_puzzle.csv.zst
 *
 * Writes public/puzzles/. The same file always gives the same pool.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { open as openFile } from 'node:fs/promises';
import path from 'node:path';
import { zstdDecompressSync } from 'node:zlib';
import { Chess } from 'chessops/chess';
import { parseFen } from 'chessops/fen';
import { parseUci } from 'chessops/util';

import { LEVELS, TOPICS } from '../src/lib/puzzles/catalogue.ts';

const TARGET = 20_000;
const OUT = path.join(import.meta.dirname, '../public/puzzles');
const source = process.argv[2];
if (!source) throw new Error('Give the path to lichess_db_puzzle.csv.zst');

/**
 * The file's lines. It's written by pzstd: each compressed frame follows a
 * 12-byte marker with the frame's size, which Node's own stream can't read.
 */
async function* readLines(file) {
  const handle = await openFile(file);
  const { size } = await handle.stat();
  const read = async (at, length) => {
    const { buffer, bytesRead } = await handle.read(
      Buffer.alloc(length),
      0,
      length,
      at,
    );
    if (bytesRead !== length) throw new Error('The file is cut short');
    return buffer;
  };
  let rest = '';
  for (let at = 0; at < size; ) {
    const marker = await read(at, 12);
    if (marker.readUInt32LE(0) !== 0x184d2a50 || marker.readUInt32LE(4) !== 4) {
      throw new Error('Not the expected pzstd format');
    }
    const length = marker.readUInt32LE(8);
    const frame = zstdDecompressSync(await read(at + 12, length));
    at += 12 + length;
    const lines = (rest + frame.toString('latin1')).split('\n');
    rest = lines.pop();
    yield* lines;
  }
  if (rest) yield rest;
  await handle.close();
}

/** Well tested: liked, played often, and with a settled rating. */
const wellTested = ({ popularity, plays, deviation }) =>
  popularity >= 85 && plays >= 500 && deviation <= 90;

/** A puzzle whose every move is legal, ending after one of the solver's. */
function isSound({ fen, moves }) {
  if (moves.length < 2 || moves.length % 2) return false;
  const setup = parseFen(fen);
  if (setup.isErr) return false;
  const position = Chess.fromSetup(setup.value);
  if (position.isErr) return false;
  const pos = position.value;
  return moves.every((uci) => {
    const move = parseUci(uci);
    if (!move || !pos.isLegal(move)) return false;
    pos.play(move);
    return true;
  });
}

/** FNV-1a: an even, repeatable shuffle by puzzle id. */
function shuffleKey(id) {
  let hash = 0x811c9dc5;
  for (const char of id) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  }
  return hash;
}

const topicIds = new Set(TOPICS.map((t) => t.id));
/** "level topic" → the best candidates for it. */
const buckets = new Map();
for (const level of LEVELS) {
  for (const { id } of TOPICS) buckets.set(`${level.id} ${id}`, []);
}

let read = 0;
let passed = 0;
for await (const line of readLines(source)) {
  // No field contains a comma or a quote.
  const [id, fen, moves, rating, deviation, popularity, plays, themes] =
    line.split(',');
  if (id === 'PuzzleId') continue;
  read++;
  const puzzle = {
    id,
    fen,
    moves: moves.split(' '),
    rating: +rating,
    deviation: +deviation,
    popularity: +popularity,
    plays: +plays,
  };
  if (!wellTested(puzzle)) continue;
  const topics = themes.split(' ').filter((t) => topicIds.has(t));
  if (topics.length === 0) continue;
  passed++;
  puzzle.topics = topics;
  puzzle.key = shuffleKey(id);
  const level = LEVELS.findLast((l) => puzzle.rating >= l.from);
  for (const topic of topics) buckets.get(`${level.id} ${topic}`).push(puzzle);
}
for (const bucket of buckets.values()) bucket.sort((a, b) => a.key - b.key);
console.log(`${read} puzzles read, ${passed} well tested`);

// Deal one puzzle at a time to whichever topic and level has the fewest, so
// rare topics aren't crowded out. A puzzle counts for all of its topics.
const chosen = new Map();
const counts = new Map([...buckets.keys()].map((name) => [name, 0]));
const next = new Map([...buckets.keys()].map((name) => [name, 0]));
const open = new Set(buckets.keys());
let unsound = 0;
while (chosen.size < TARGET && open.size > 0) {
  let name;
  for (const candidate of open) {
    if (!name || counts.get(candidate) < counts.get(name)) name = candidate;
  }
  const bucket = buckets.get(name);
  let puzzle;
  while (!puzzle && next.get(name) < bucket.length) {
    const candidate = bucket[next.get(name)];
    next.set(name, next.get(name) + 1);
    if (chosen.has(candidate.id)) continue;
    if (isSound(candidate)) puzzle = candidate;
    else unsound++;
  }
  if (!puzzle) {
    open.delete(name);
    continue;
  }
  chosen.set(puzzle.id, puzzle);
  const [level] = name.split(' ');
  for (const topic of puzzle.topics) {
    const key = `${level} ${topic}`;
    counts.set(key, counts.get(key) + 1);
  }
}

if (chosen.size < TARGET) {
  throw new Error(`Only ${chosen.size} puzzles fit, so nothing was written`);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const index = { total: chosen.size, levels: {} };
for (const level of LEVELS) {
  const puzzles = [...chosen.values()]
    .filter((p) => LEVELS.findLast((l) => p.rating >= l.from) === level)
    .sort((a, b) => a.key - b.key);
  index.levels[level.id] = {
    total: puzzles.length,
    topics: Object.fromEntries(
      TOPICS.map(({ id }) => [id, counts.get(`${level.id} ${id}`)]),
    ),
  };
  const rows = puzzles.map((p) =>
    [p.id, p.fen, p.moves.join(' '), p.rating, p.topics.join(' ')].join(','),
  );
  writeFileSync(path.join(OUT, `${level.id}.csv`), rows.join('\n') + '\n');
}
writeFileSync(
  path.join(OUT, 'index.json'),
  JSON.stringify(index, null, 2) + '\n',
);
console.log(`${chosen.size} chosen, ${unsound} dropped as unsound`);
console.table(
  Object.fromEntries(
    TOPICS.map(({ id }) => [
      id,
      Object.fromEntries(
        LEVELS.map((l) => [l.id, index.levels[l.id].topics[id]]),
      ),
    ]),
  ),
);
