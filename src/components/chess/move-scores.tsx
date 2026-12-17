import type { MoveScore, Score } from '@/lib/games/repertoire';
import { cn } from '@/lib/utils';

type Part = { key: 'won' | 'drawn' | 'lost'; label: string; className: string };

const PLAYER: Part[] = [
  { key: 'won', label: 'won', className: 'bg-ok/20' },
  { key: 'drawn', label: 'drew', className: 'bg-line-soft' },
  { key: 'lost', label: 'lost', className: 'bg-error/20' },
];
const SIDES: Part[] = [
  {
    key: 'won',
    label: 'White won',
    className: 'bg-eval-white text-eval-black',
  },
  { key: 'drawn', label: 'drew', className: 'bg-line-soft' },
  {
    key: 'lost',
    label: 'Black won',
    className: 'bg-eval-black text-eval-white',
  },
];

/** Too narrow for its percentage below this. */
const LABEL_FROM = 18;

const percent = (count: number, score: Score) => {
  const finished = score.won + score.drawn + score.lost;
  return finished ? Math.round((100 * count) / finished) : 0;
};

const describe = (score: Score, parts: Part[]) =>
  parts
    .map(({ key, label }) => `${label} ${percent(score[key], score)}%`)
    .join(', ');

/** 627123 as "627K", so a column of them stays narrow. */
const short = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumSignificantDigits: 3,
});

type MoveScoresProps = {
  moves: (MoveScore & { rating?: number })[];
  /** "1." or "1…" */
  number: string;
  /** Whose results these are. Without it they're White's, drawn, and Black's. */
  player?: string;
  onPlay: (san: string) => void;
};

/** Moves played in a position, how often, and how that went. */
export function MoveScores({ moves, number, player, onPlay }: MoveScoresProps) {
  const parts = player ? PLAYER : SIDES;
  const rated = moves.some(({ rating }) => rating);
  return (
    <div>
      <div
        aria-hidden
        className="flex gap-3 px-4 pt-3 pb-1 text-meta text-muted-foreground"
      >
        <span className="w-18">Move</span>
        <span className="w-10 text-right">Games</span>
        <span className="min-w-0 flex-1">
          {player ? `${player} won · drew · lost` : 'White · draw · Black'}
        </span>
        {rated && <span className="w-12 text-right">Rating</span>}
      </div>
      <ul className="relative max-h-[min(360px,45dvh)] overflow-y-auto pb-2">
        {moves.map((move) => (
          <li key={move.san}>
            <button
              type="button"
              onClick={() => onPlay(move.san)}
              className="flex min-h-9 w-full items-center gap-3 px-4 py-1.5 text-left -outline-offset-2 hover:bg-raised pointer-coarse:min-h-11"
            >
              <span className="w-18 font-mono text-notation font-semibold">
                {number}
                {move.san}
              </span>
              <span className="w-10 text-right font-mono text-data">
                <span aria-hidden={move.games > 999 || undefined}>
                  {short.format(move.games)}
                </span>
                <span className="sr-only">
                  {move.games > 999 && move.games.toLocaleString('en')}
                  {move.games === 1 ? ' game' : ' games'}: {player}{' '}
                  {describe(move, parts)}
                </span>
              </span>
              <ScoreBar score={move} parts={parts} />
              {rated && (
                <span className="w-12 text-right font-mono text-data text-dim">
                  {move.rating && (
                    <span className="sr-only">average rating </span>
                  )}
                  {move.rating}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ScoreBar({ score, parts }: { score: Score; parts: Part[] }) {
  return (
    <span
      aria-hidden
      title={describe(score, parts)}
      className="flex h-5 min-w-0 flex-1 overflow-hidden rounded-sm border border-line"
    >
      {parts.map(({ key, className }, i) => {
        const share = percent(score[key], score);
        if (share === 0) return null;
        return (
          <span
            key={key}
            style={{ flexGrow: share }}
            className={cn(
              'flex min-w-0 basis-0 items-center justify-center overflow-hidden font-mono text-[11px] leading-none text-foreground',
              i > 0 && 'border-l border-line first:border-l-0',
              className,
            )}
          >
            {share >= LABEL_FROM && `${share}%`}
          </span>
        );
      })}
    </span>
  );
}
