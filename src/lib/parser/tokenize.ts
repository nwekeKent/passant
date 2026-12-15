export type LexemeKind =
  | 'number'
  | 'word'
  | 'nag'
  | 'open'
  | 'close'
  | 'result'
  | 'punctuation';

export type Lexeme = {
  kind: LexemeKind;
  text: string;
  /** Offsets into the cleaned text. */
  start: number;
  end: number;
  /** Which line of the text it's on. */
  line: number;
  /** Numbers: 12 for "12.", "12...", "12". */
  value?: number;
  /** Numbers: "12..." or bare "...", so Black's move comes next. */
  black?: boolean;
  /** Numbers: whether a dot followed. "12 Nf3" has none. */
  dotted?: boolean;
  /** Numbers: letters stood in for digits ("l1."). Only a guess so far. */
  confused?: boolean;
};

const RESULT = /(?:1-0|0-1|1\/2-1\/2|\*)(?![\w-])/y;
const NUMBER = /(\d{1,4})(?:((?:[ \t]*\.){1,4})|(?=\D|$))/y;
const CONFUSED_NUMBER =
  /(?=\d*[lIO|S])([0-9lIO|S]{1,3})(\.{1,4})(?=[ \t]*[A-Za-z0-9])/y;
const DOTS = /\.(?:[ \t]*\.){1,3}(?=\s*[A-Za-z0-9])/y;
const NAG = /\$\d+|[!?]{1,2}|\+-|-\+|\+\/-|-\/\+|\+=|=\+|[±∓⩲⩱∞□=](?![\w])/y;
const WORD = /[^\s()[\]{}]+/y;
const TRAILING_NAG = /(?:[!?]{1,2}|[±∓⩲⩱∞□]|\+-|-\+|\+\/-|-\/\+)$/;
const TRAILING_PUNCTUATION = /[.,;:'"”’»]+$/;
const LEADING_PUNCTUATION = /^['"“‘«„,;:.-]+/;

const DIGITS: Record<string, string> = {
  l: '1',
  I: '1',
  '|': '1',
  O: '0',
  S: '5',
};

/** Step 2: split cleaned text into pieces, without deciding what they mean. */
export function tokenize(text: string): Lexeme[] {
  const lexemes: Lexeme[] = [];
  let i = 0;
  let line = 0;

  const match = (pattern: RegExp) => {
    pattern.lastIndex = i;
    return pattern.exec(text);
  };
  const push = (kind: LexemeKind, length: number, extra?: Partial<Lexeme>) => {
    if (length === 0) return;
    lexemes.push({
      kind,
      text: text.slice(i, i + length),
      start: i,
      end: i + length,
      line,
      ...extra,
    });
    i += length;
  };

  while (i < text.length) {
    const char = text[i];
    if (char === '\n') line++;
    if (/\s/.test(char)) {
      i++;
      continue;
    }
    if ('([{'.includes(char)) {
      push('open', 1);
      continue;
    }
    if (')]}'.includes(char)) {
      push('close', 1);
      continue;
    }
    const result = match(RESULT);
    if (result) {
      push('result', result[0].length);
      continue;
    }
    const confused = match(CONFUSED_NUMBER);
    if (confused) {
      const digits = confused[1].replace(/\D/g, (c) => DIGITS[c]);
      push('number', confused[0].length, {
        value: Number(digits),
        black: confused[2].length >= 2,
        dotted: true,
        confused: true,
      });
      continue;
    }
    const number = match(NUMBER);
    // "0-0" is castling, not a zero.
    if (number && !/^[0-9]+-[0O]/.test(text.slice(i, i + 4))) {
      const dots = (number[2] ?? '').replace(/\s/g, '').length;
      push('number', number[0].length, {
        value: Number(number[1]),
        black: dots >= 2,
        dotted: dots > 0,
      });
      continue;
    }
    const dots = match(DOTS);
    if (dots) {
      push('number', dots[0].length, { black: true, dotted: true });
      continue;
    }
    const nag = match(NAG);
    if (nag) {
      push('nag', nag[0].length);
      continue;
    }

    const word = match(WORD)![0];
    const leading = LEADING_PUNCTUATION.exec(word)?.[0].length ?? 0;
    push('punctuation', leading);
    let rest = word.slice(leading);
    if (!rest) continue;
    const tail: [LexemeKind, number][] = [];
    if (!/^e\.?p\.$/i.test(rest)) {
      while (rest) {
        const nagTail = TRAILING_NAG.exec(rest);
        const end = nagTail ?? TRAILING_PUNCTUATION.exec(rest);
        if (!end) break;
        tail.unshift([nagTail ? 'nag' : 'punctuation', end[0].length]);
        rest = rest.slice(0, -end[0].length);
      }
    }
    push('word', rest.length);
    for (const [kind, length] of tail) push(kind, length);
  }
  return lexemes;
}
