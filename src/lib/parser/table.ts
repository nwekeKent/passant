/** A word and where it's printed. Any unit, with y going down. */
export type PlacedWord = {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/** An opening table: each column is one line of play. */
export type OpeningTable = {
  columns: {
    /** As printed above it, or its place in the table. */
    label: string;
    /** The moves in reading order, with those before the table in front. */
    text: string;
  }[];
};

type Line = { words: PlacedWord[]; top: number; bottom: number };
type Cell = { text: string; left: number; right: number };
type Row = { number?: string; cells: Cell[] };

const NUMBER = /^\d{1,2}\.?$/;
/** Longer runs lead the eye to the next column; "..." means Black's move. */
const MAX_ELLIPSIS = 4;

const middle = ({ left, right }: { left: number; right: number }) =>
  (left + right) / 2;

function toLines(words: PlacedWord[]): Line[] {
  const lines: Line[] = [];
  const byHeight = [...words].sort(
    (a, b) => a.top + a.bottom - (b.top + b.bottom),
  );
  for (const word of byHeight) {
    const line = lines.at(-1);
    const centre = (word.top + word.bottom) / 2;
    if (line && centre < line.bottom && centre > line.top) {
      line.words.push(word);
    } else lines.push({ words: [word], top: word.top, bottom: word.bottom });
  }
  for (const line of lines) line.words.sort((a, b) => a.left - b.left);
  return lines;
}

const countDots = (text: string) => text.replaceAll('…', '...').length;

/** Pull a line apart at its wide gaps and at rows of dots. */
function toRow({ words, top, bottom }: Line): Row {
  const numbered = NUMBER.test(words[0].text);
  const rest = numbered ? words.slice(1) : words;
  const gap = (bottom - top) * 0.9;

  // "Nf3......" has its dots attached.
  const pieces = rest.flatMap((word) => {
    const [, move, dots] = /^(.*[^.…])([.…]{2,})$/u.exec(word.text) ?? [];
    if (!move || countDots(dots) <= MAX_ELLIPSIS) return word;
    const at =
      word.left + (word.right - word.left) * (move.length / word.text.length);
    return [
      { ...word, text: move, right: at },
      { ...word, text: dots, left: at },
    ];
  });

  const cells: Cell[] = [];
  let open = false;
  for (let i = 0; i < pieces.length; i++) {
    let end = i;
    while (/^[.…]+$/u.test(pieces[end]?.text ?? '')) end++;
    const dots = pieces
      .slice(i, end)
      .reduce((sum, { text }) => sum + countDots(text), 0);
    if (dots > MAX_ELLIPSIS) {
      open = false;
      i = end - 1;
      continue;
    }
    const { text, left, right } = pieces[i];
    const last = cells.at(-1);
    if (open && last && left - last.right < gap) {
      last.text += ` ${text}`;
      last.right = right;
    } else cells.push({ text, left, right });
    open = true;
  }
  return { number: numbered ? words[0].text : undefined, cells };
}

/** "1 2 3 4" above the columns. One misread number doesn't matter. */
function readHeader({ words }: Line): string[] | undefined {
  if (words.length < 2) return undefined;
  const firsts = words.flatMap(({ text }, i) =>
    /^\d{1,3}$/.test(text) ? [Number(text) - i] : [],
  );
  const same = firsts.every((n) => n === firsts[0]);
  if (firsts.length < 2 || !same || firsts.length < words.length - 1) {
    return undefined;
  }
  if (words.some(({ text }) => text.length > 3)) return undefined;
  return words.map((_, i) => String(firsts[0] + i));
}

/** Where columns start, from the rows themselves, when nothing heads them. */
function findColumns(rows: Row[], tolerance: number): number[] {
  const starts: { at: number; count: number }[] = [];
  const lefts = rows.flatMap((r) => r.cells.map((c) => c.left));
  for (const left of lefts.sort((a, b) => a - b)) {
    const last = starts.at(-1);
    if (last && left - last.at < tolerance) last.count++;
    else starts.push({ at: left, count: 1 });
  }
  return starts.filter((s) => s.count > 1).map((s) => s.at);
}

const textOf = (line: Line) => line.words.map((w) => w.text).join(' ');

/**
 * Read an opening table, where every column is a line and White's and Black's
 * moves are under each other. Undefined if the words aren't laid out as one.
 *
 * A column that starts lower down shares the moves above with the column to
 * its left. Nothing here is checked: the text goes through the parser.
 */
export function readTable(words: PlacedWord[]): OpeningTable | undefined {
  const lines = toLines(words.filter((w) => w.text.trim()));
  const rows = lines.map(toRow);
  const headerAt = lines.findIndex((line) => readHeader(line));
  const labels = headerAt >= 0 ? readHeader(lines[headerAt]) : undefined;

  const first = labels
    ? headerAt + 1
    : rows.findIndex(
        (row, i) =>
          row.number &&
          row.cells.length > 1 &&
          rows[i + 1] &&
          !rows[i + 1].number &&
          rows[i + 1].cells.length > 1,
      );
  if (first < 0) return undefined;

  // The table ends where text starts under the move numbers.
  const numberEdge = Math.max(
    ...rows.slice(first).flatMap((row, i) => {
      const { words: printed } = lines[first + i];
      return row.number && row.cells.length ? [printed[0].right] : [];
    }),
    -Infinity,
  );
  let end = first;
  while (
    end < rows.length &&
    (rows[end].number || lines[end].words[0].left > numberEdge)
  ) {
    end++;
  }
  const body = rows.slice(first, end);
  const numbered = body.filter((row) => row.number).length;
  // A score sheet has both players' moves on one line. This isn't that.
  if (numbered < 2 || body.length - numbered < numbered / 2) return undefined;

  const { top, bottom } = lines[first];
  const anchors = labels
    ? lines[headerAt].words.map(middle)
    : findColumns(body, (bottom - top) * 1.5);
  if (anchors.length < 2) return undefined;
  const nearest = (cell: Cell) => {
    const at = labels ? middle(cell) : cell.left;
    const away = anchors.map((a) => Math.abs(a - at));
    return away.indexOf(Math.min(...away));
  };

  const stem = lines
    .slice(0, labels ? headerAt : first)
    .map(textOf)
    .join('\n');
  const own = body.map((row) => {
    const texts = anchors.map(() => '');
    for (const cell of row.cells) {
      const column = nearest(cell);
      texts[column] = `${texts[column]} ${cell.text}`.trim();
    }
    return texts;
  });

  let left: string[] = body.map(() => '');
  const columns = anchors.flatMap((_, column) => {
    const starts = own.findIndex((texts) => texts[column]);
    if (starts < 0) return [];
    const moves = body.map((_, i) => {
      const cell = own[i][column];
      if (i < starts) return left[i];
      // "... d6": only Black's move is new, so White's is the one to the left.
      const white = left[i].split(' ')[0];
      return i === starts && /[a-h]|O/.test(white)
        ? cell.replace(/^(?:\.\s*){2,4}/, `${white} `)
        : cell;
    });
    left = moves;
    const text = body
      .flatMap(({ number }, i) =>
        moves[i] ? [`${number ? `${number} ` : ''}${moves[i]}`] : [],
      )
      .join('\n');
    return {
      label: labels?.[column] ?? String(column + 1),
      text: stem ? `${stem}\n${text}` : text,
    };
  });
  return columns.length > 1 ? { columns } : undefined;
}
