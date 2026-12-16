import { LEVELS, TOPICS, type LevelId, type TopicId } from './catalogue';
import type { PoolIndex, Puzzle } from './types';

// The pool is part of the app: no outside host is involved.
const BASE = `${import.meta.env.BASE_URL}puzzles/`;

const TOPIC_IDS = new Set<string>(TOPICS.map((t) => t.id));

/** Read a level's file: `id,fen,moves,rating,topics` per line. */
export function parsePuzzles(csv: string): Puzzle[] {
  return csv.split('\n').flatMap((line) => {
    const [id, fen, moves, rating, topics] = line.split(',');
    if (!id || !fen || !moves || !topics) return [];
    return {
      id,
      fen,
      moves: moves.split(' '),
      rating: Number(rating),
      topics: topics.split(' ').filter((t): t is TopicId => TOPIC_IDS.has(t)),
    };
  });
}

export function levelOf(rating: number): LevelId {
  return (LEVELS.findLast((level) => rating >= level.from) ?? LEVELS[0]).id;
}

async function get(file: string): Promise<Response> {
  const response = await fetch(BASE + file);
  // A missing file can come back as the app's own page.
  if (
    !response.ok ||
    response.headers.get('content-type')?.includes('text/html')
  ) {
    throw new Error("The puzzles couldn't be loaded");
  }
  return response;
}

export async function loadIndex(): Promise<PoolIndex> {
  return (await get('index.json')).json() as Promise<PoolIndex>;
}

export async function loadLevel(level: LevelId): Promise<Puzzle[]> {
  return parsePuzzles(await (await get(`${level}.csv`)).text());
}
