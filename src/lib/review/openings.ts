import { positionKey } from '@/lib/chess/position-key';

/** Names by position key. Built by scripts/build-openings.mjs. */
export type Openings = Record<string, string>;

let loaded: Promise<Openings> | undefined;

/** Part of the app, so it works offline. */
export function loadOpenings(): Promise<Openings> {
  loaded ??= fetch(`${import.meta.env.BASE_URL}openings.json`).then(
    (response) => {
      if (!response.ok) throw new Error("The openings couldn't be loaded");
      return response.json() as Promise<Openings>;
    },
  );
  // Try again next time.
  loaded.catch(() => (loaded = undefined));
  return loaded;
}

/**
 * How many moves follow a known opening, and its name. `fens` starts with the
 * position before the first move. Positions on the way to a known one count.
 */
export function findOpening(
  fens: string[],
  openings: Openings,
): { book: number; opening?: string } {
  for (let ply = fens.length - 1; ply > 0; ply--) {
    const opening = openings[positionKey(fens[ply])];
    if (opening) return { book: ply, opening };
  }
  return { book: 0 };
}
