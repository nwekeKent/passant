import type { Side } from '@/lib/chess/position';
import type { GuideText } from './guides';

/** A line to learn, from the starting position. */
export type OpeningLine = {
  name: string;
  /** SAN. */
  moves: string[];
  /** What to know about each move, by its place in `moves`. */
  comments?: Record<number, string>;
  /** The guide it's from. */
  guide?: string;
};

export type Guide = Omit<GuideText, 'lines'> & { lines: OpeningLine[] };

/** "e4 {Good.} e5" as moves, and the words about each. */
export function parseGuideMoves(
  text: string,
): Required<Pick<OpeningLine, 'moves' | 'comments'>> {
  const moves: string[] = [];
  const comments: Record<number, string> = {};
  for (const [, comment, san] of text.matchAll(/\{([^}]*)\}|([^\s{]+)/g)) {
    if (san) moves.push(san);
    else comments[moves.length - 1] = comment;
  }
  return { moves, comments };
}

/**
 * Lines that begin alike share what's said about those moves, so it only has
 * to be written once.
 */
export function shareComments(lines: OpeningLine[]): OpeningLine[] {
  const prefix = ({ moves }: OpeningLine, i: number) =>
    moves.slice(0, i + 1).join(' ');
  const said = new Map<string, string>();
  for (const line of lines) {
    for (const [i, comment] of Object.entries(line.comments ?? {})) {
      const key = prefix(line, Number(i));
      if (!said.has(key)) said.set(key, comment);
    }
  }
  return lines.map((line) => ({
    ...line,
    comments: Object.fromEntries(
      line.moves.flatMap((_, i) => {
        const comment = line.comments?.[i] ?? said.get(prefix(line, i));
        return comment ? [[i, comment]] : [];
      }),
    ),
  }));
}

/** The written guides, loaded when they're needed. */
export async function loadGuides(): Promise<Guide[]> {
  const { GUIDES } = await import('./guides');
  return GUIDES.map((guide) => ({
    ...guide,
    lines: shareComments(
      guide.lines.map(({ name, moves }) => ({
        name: `${guide.name}: ${name}`,
        ...parseGuideMoves(moves),
        guide: guide.id,
      })),
    ),
  }));
}

/** [code, name, moves]. Built by scripts/build-openings.mjs. */
type Row = [code: string, name: string, moves: string];

/** Every named line in Lichess's list. Part of the app, so it works offline. */
export async function loadNamedLines(): Promise<OpeningLine[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}opening-lines.json`);
  if (!response.ok) throw new Error("The openings couldn't be loaded");
  return readRows((await response.json()) as Row[]);
}

export const readRows = (rows: Row[]): OpeningLine[] =>
  rows.map(([, name, moves]) => ({ name, moves: moves.split(' ') }));

/** "Sicilian Defense: Najdorf Variation" is one of the Sicilian Defense. */
export const familyOf = (name: string) => name.split(':')[0];

export const slugOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ']/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export type Family = { id: string; name: string; lines: OpeningLine[] };

/** Openings by family, in the order of their names. */
export function familiesOf(lines: OpeningLine[]): Family[] {
  const families = new Map<string, Family>();
  for (const line of lines) {
    const name = familyOf(line.name);
    const family = families.get(name);
    if (family) family.lines.push(line);
    else families.set(name, { id: slugOf(name), name, lines: [line] });
  }
  return [...families.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const plain = (text: string) => slugOf(text).replaceAll('-', ' ');

/** Lines with every word of `query` in their name, accents aside. */
export function searchLines(
  lines: OpeningLine[],
  query: string,
): OpeningLine[] {
  const words = plain(query).split(' ').filter(Boolean);
  if (words.length === 0) return lines;
  return lines.filter(({ name }) => {
    const text = plain(name);
    return words.every((word) => text.includes(word));
  });
}

/** Whether a side has a move to learn in it. */
export const hasMoveFor = (side: Side, moves: string[]) =>
  moves.length >= (side === 'white' ? 1 : 2);

/** "1.e4 e5 2.Nf3" */
export const formatMoves = (moves: string[]) =>
  moves.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}.${san}` : san)).join(' ');
