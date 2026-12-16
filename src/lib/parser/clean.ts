/** Cleaned text, and for each of its characters the offset it came from. */
export type CleanText = { text: string; map: number[] };

const INVISIBLE = /[\u00ad\u200b-\u200d\u2060\ufeff]/;
const DASH = /[\u2010-\u2015\u2212]/;
// Footnote marks. Folding "Nf3²" to "Nf32" would damage the move.
const SUPERSCRIPT = /[\u00b2\u00b3\u00b9\u2070-\u209f]/;

const FIGURINES: Record<string, string> = {
  '♔': 'K',
  '♕': 'Q',
  '♖': 'R',
  '♗': 'B',
  '♘': 'N',
  '♙': '',
  '♚': 'K',
  '♛': 'Q',
  '♜': 'R',
  '♝': 'B',
  '♞': 'N',
  '♟': '',
};

function cleanChar(char: string): string {
  if (INVISIBLE.test(char) || char === '\ufe0e' || char === '\ufe0f') return '';
  if (DASH.test(char)) return '-';
  if (SUPERSCRIPT.test(char)) return ' ';
  if (char === '\n') return '\n';
  if (char === '\r') return '';
  if (/\s/.test(char)) return ' ';
  const figurine = FIGURINES[char];
  if (figurine !== undefined) return figurine;
  return char.normalize('NFKC').replace('\u2044', '/');
}

/**
 * Step 1: one kind of dash and space, letters for figurines, no invisible
 * characters, and words split over two lines put back together.
 */
export function clean(raw: string): CleanText {
  let text = '';
  const map: number[] = [];
  let offset = 0;
  for (const char of raw) {
    for (const out of cleanChar(char)) {
      text += out;
      map.push(offset);
    }
    offset += char.length;
  }

  let joined = '';
  const joinedMap: number[] = [];
  let from = 0;
  const keep = (to: number) => {
    joined += text.slice(from, to);
    for (let i = from; i < to; i++) joinedMap.push(map[i]);
  };
  // "na-\ntural" loses its hyphen; "O-\nO" keeps it.
  for (const match of text.matchAll(/(\w)-[ ]*\n[ ]*(?=(\w))/g)) {
    const castling = /[0Oo]/.test(match[1]) && /[0O]/.test(match[2]);
    const word = /[a-zA-Z]/.test(match[1]) && /[a-z]/.test(match[2]);
    if (!castling && !word) continue;
    keep(match.index + (castling ? 2 : 1));
    from = match.index + match[0].length;
  }
  keep(text.length);
  return { text: joined, map: joinedMap };
}
