/** A way to read a piece of text as SAN, and what had to be assumed. */
export type Reading = { san: string; note?: string };

const PLAIN =
  /^(?:[KQRBN]?[a-h]?[1-8]?[x-]?[a-h][1-8](?:=?[QRBN])?|O-O(?:-O)?)$/;
const FOREIGN = /^([A-Z])([a-h]?[1-8]?[x-]?[a-h][1-8])$/;

export type PieceLanguage = {
  name: string;
  letters: Record<string, string>;
  /** Its letters are tried before the English ones. */
  first: boolean;
};

const GERMAN = { K: 'K', D: 'Q', T: 'R', L: 'B', S: 'N' };
const DUTCH = { K: 'K', D: 'Q', T: 'R', L: 'B', P: 'N' };
const FRENCH = { R: 'K', D: 'Q', T: 'R', F: 'B', C: 'N' };
const SPANISH = { R: 'K', D: 'Q', T: 'R', A: 'B', C: 'N' };

/** Strip check marks and "e.p.", and settle on one way to write the rest. */
export function tidy(text: string): string {
  return (
    text
      .replace(/e\.?p\.?$/i, '')
      .replace(/(?:[+#†‡]+|ch|mate|\+\+)$/, '')
      // A dagger for check, read as a letter: "Qh4t".
      .replace(/(?<=[a-h][1-8])t$/, '')
      .replace(/[×:]/g, 'x')
      .replace(/^[0Oo]-[0Oo]-[0Oo]$/, 'O-O-O')
      .replace(/^[0Oo]-[0Oo]$/, 'O-O')
      .replace(/(?<=[1-8])N$/, '')
  );
}

/**
 * Which language the piece letters are in, from letters English doesn't use.
 * Undefined means English.
 */
export function detectLanguage(words: string[]): PieceLanguage | undefined {
  const seen = new Set<string>();
  for (const word of words) {
    const letter = FOREIGN.exec(tidy(word))?.[1];
    if (letter) seen.add(letter);
  }
  const has = (letters: string) => [...letters].some((l) => seen.has(l));
  const language = has('S')
    ? { name: 'German', letters: GERMAN }
    : has('F')
      ? { name: 'French', letters: FRENCH }
      : has('AC')
        ? { name: 'Spanish', letters: SPANISH }
        : has('P')
          ? { name: 'Dutch', letters: DUTCH }
          : has('LDT')
            ? { name: 'German', letters: GERMAN }
            : undefined;
  // "R" is the king in French and Spanish but a rook in English. Trust the
  // foreign reading first only if nothing in the text looks English.
  return language && { ...language, first: !has('NBQ') };
}

/** Whether the text has the form of a move, legal or not. */
export function looksLikeMove(text: string, language?: PieceLanguage): boolean {
  return readings(text, language).length > 0;
}

/** Step 3: ways to read the text as SAN, best first. Empty if there's none. */
export function readings(text: string, language?: PieceLanguage): Reading[] {
  const base = tidy(text);
  const found: Reading[] = [];
  const foreign = language && FOREIGN.exec(base);
  const piece = foreign && language.letters[foreign[1]];
  const translated = piece && { san: piece + foreign[2] };
  if (translated && language.first) found.push(translated);
  if (PLAIN.test(base)) found.push({ san: base });
  if (translated && !language.first) found.push(translated);
  if (found.length > 0) return found;

  // No rank is written "l", so this can only be a 1.
  const misread = /^(.*[a-h])([lI|])$/.exec(base);
  if (misread) {
    return readings(`${misread[1]}1`, language).map(({ san }) => ({
      san,
      note: `read “${misread[2]}” as 1`,
    }));
  }
  if (/^[nkqr][a-hx1-8]/.test(base)) {
    const upper = base[0].toUpperCase() + base.slice(1);
    if (PLAIN.test(upper)) return [{ san: upper }];
  }
  return [];
}

/**
 * Text where a move should be that isn't an ordinary word: "N§3", "P-K4",
 * "Qhh5". Such a token is shown as unreadable rather than taken for prose.
 */
export function looksDamaged(text: string, afterNumber: boolean): boolean {
  if (/[a-h][1-8]/i.test(text) && text.length <= 8) return true;
  if (!afterNumber) return false;
  if (/^[A-Za-z]{2}$/.test(text)) {
    return /^[KQRBN][a-hx]$/.test(text) && text !== 'Be';
  }
  return (
    text.length <= 8 && !/^[\p{L}'’-]+$/u.test(text) && /\p{L}/u.test(text)
  );
}

/** Characters often taken for one another when a PDF or scan is read. */
const CONFUSED = ['1lI|iJ', '0OoQD', '5S§s', '8B&3', '2Z', '6b', 'ceo', 'f£tl'];

function substitution(a: string, b: string): number {
  if (a === b) return 0;
  if (a.toLowerCase() === b.toLowerCase()) return 0.3;
  return CONFUSED.some((set) => set.includes(a) && set.includes(b)) ? 0.5 : 1;
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j] + 1,
        // A letter left out ("Nd2" for "Nbd2") is likelier than a wrong one.
        next[j - 1] + 0.8,
        row[j - 1] + substitution(a[i - 1], b[j - 1]),
      );
    }
    row = next;
  }
  return row[b.length];
}

/** Legal moves within one slip of the text, closest first. */
export function suggest(
  text: string,
  legal: string[],
  language?: PieceLanguage,
): string[] {
  const wanted = [tidy(text), ...readings(text, language).map((r) => r.san)];
  return legal
    .map((san) => ({
      san,
      cost: Math.min(
        ...wanted.map((w) => distance(w, san.replace(/[+#]$/, ''))),
      ),
    }))
    .filter(({ cost }) => cost <= 1)
    .sort((a, b) => a.cost - b.cost)
    .slice(0, 4)
    .map(({ san }) => san);
}
