import { memo, type ReactNode } from 'react';

import { HiddenMove, MoveToken, type MoveTokenState } from '@/components/chess';
import { bareSan } from '@/lib/chess/guess';
import { clean, type ParsedToken } from '@/lib/parser';

import type { FoundExample } from '../hooks/use-section';
import { hiddenRange, type ReadingPlace } from '../lib/reading-place';

export type TextActions = {
  onMove: (example: FoundExample, nodeId: string | null) => void;
  onProblem: (
    example: FoundExample,
    token: ParsedToken,
    anchor: HTMLElement,
  ) => void;
  /** Pointing at a move that's only mentioned. */
  onHint: (example?: FoundExample, token?: ParsedToken) => void;
};

const mono = 'font-mono font-semibold text-muted-foreground';

type Props = TextActions & {
  /** A run of the section's text, and where it starts. */
  text: string;
  start: number;
  found: FoundExample[];
  place?: ReadingPlace;
};

/** A run of book text, with the moves in it to press (B3). */
export const BookText = memo(function BookText({
  text,
  start,
  found,
  place,
  ...actions
}: Props) {
  const end = start + text.length;
  const out: ReactNode[] = [];
  const hidden = hiddenRange(place);
  let at = start;

  const words = (to: number) => {
    if (to > at) out.push(text.slice(at - start, to - start));
    at = Math.max(at, to);
  };

  for (const example of found) {
    if (example.end <= start || example.start >= end) continue;
    const here = place?.example === example ? place : undefined;
    const { tokens } = example;
    for (let i = firstAfter(tokens, at); i < tokens.length; i++) {
      const token = tokens[i];
      if (token.start >= end) break;
      if (here && hidden && token.start >= hidden.from) break;
      // Begun in the run before this one, where all of it is shown.
      if (token.start < start) {
        at = Math.max(at, token.end);
        continue;
      }
      words(token.start);
      const next = tokens[i + 1];
      const numbers =
        token.status === 'number' &&
        (next?.status === 'move' || next?.status === 'unreadable') &&
        next.start < end &&
        !(here && hidden && next.start >= hidden.from);
      if (numbers) {
        const number = text.slice(token.start - start, next.start - start);
        out.push(drawToken(next, example, here, actions, number));
        at = next.end;
        i++;
      } else {
        out.push(drawToken(token, example, here, actions));
        at = token.end;
      }
    }
    if (here && hidden && hidden.from < end) {
      words(hidden.from);
      if (hidden.from >= start) {
        out.push(<HiddenMove key="hidden" ply={here.hidden!.ply} />);
      }
      at = Math.max(at, hidden.to);
    }
  }
  words(end);
  return out;
});

/** Index of the first token that ends after `offset`. */
function firstAfter(tokens: ParsedToken[], offset: number): number {
  let low = 0;
  let high = tokens.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (tokens[mid].end <= offset) low = mid + 1;
    else high = mid;
  }
  return low;
}

function drawToken(
  token: ParsedToken,
  example: FoundExample,
  place: ReadingPlace | undefined,
  { onMove, onProblem, onHint }: TextActions,
  number?: string,
): ReactNode {
  const { status, nodeId, start } = token;
  // As printed, but on one line: the book may break it anywhere.
  const text = token.text.replace(/\s+/g, ' ');

  if (status === 'move' && nodeId) {
    let state: MoveTokenState = 'ahead';
    if (place && nodeId === place.currentId) state = 'current';
    else if (token.depth > 0) state = 'variation';
    else if (place?.played.has(nodeId)) state = 'played';
    return (
      <MoveToken
        key={start}
        state={state}
        // A misprint gives way to what it was corrected to.
        san={example.saved?.fixes?.[start - example.start] ? token.san! : text}
        number={number}
        title={token.note}
        onClick={() => onMove(example, nodeId)}
      />
    );
  }
  // The move to guess, named in passing.
  if (
    place?.hidden &&
    bareSan(token.san ?? clean(token.text).text.trim()) ===
      bareSan(place.hidden.san)
  ) {
    return <span key={start}>{number}?</span>;
  }
  switch (status) {
    case 'unreadable':
      return (
        <MoveToken
          key={start}
          state="unreadable"
          san={text}
          number={number}
          title={token.note}
          aria-haspopup="dialog"
          onClick={(event) => onProblem(example, token, event.currentTarget)}
        />
      );
    case 'hint':
      return (
        <MoveToken
          key={start}
          state="hint"
          san={text}
          onPointerEnter={() => onHint(example, token)}
          onPointerLeave={() => onHint()}
          onFocus={() => onHint(example, token)}
          onBlur={() => onHint()}
          onClick={() => onMove(example, token.hint?.at ?? null)}
        />
      );
    case 'waiting':
    case 'number':
      return (
        <span
          key={start}
          className={mono}
          title={
            status === 'waiting' ? 'Waiting for an earlier move' : undefined
          }
        >
          {text}
        </span>
      );
    default:
      return text;
  }
}
