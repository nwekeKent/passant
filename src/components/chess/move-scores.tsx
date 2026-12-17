import type { MoveScore, Score } from '@/lib/games/repertoire';
import { cn } from '@/lib/utils';

const PARTS = [
  { key: 'won', label: 'won', className: 'bg-ok/20' },
  { key: 'drawn', label: 'drew', className: 'bg-line-soft' },
  { key: 'lost', label: 'lost', className: 'bg-error/20' },
] as const;

/** Too narrow for its percentage below this. */
const LABEL_FROM = 18;

const percent = (count: number, score: Score) => {
  const finished = score.won + score.drawn + score.lost;
  return finished ? Math.round((100 * count) / finished) : 0;
};

const describe = (score: Score) =>
  PARTS.map(({ key, label }) => `${label} ${percent(score[key], score)}%`).join(
    ', ',
  );

type MoveScoresProps = {
  moves: MoveScore[];
  /** "1." or "1…" */
  number: string;
  /** Whose results these are. */
  player: string;
  onPlay: (san: string) => void;
};

/** Moves played in a position, how often, and how that went. */
export function MoveScores({ moves, number, player, onPlay }: MoveScoresProps) {
  return (
    <div>
      <div
        aria-hidden
        className="flex gap-3 px-4 pt-3 pb-1 text-meta text-muted-foreground"
      >
        <span className="w-18">Move</span>
        <span className="w-10 text-right">Games</span>
        <span className="min-w-0 flex-1">{player} won · drew · lost</span>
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
                {move.games}
                <span className="sr-only">
                  {move.games === 1 ? ' game' : ' games'}: {player}{' '}
                  {describe(move)}
                </span>
              </span>
              <ScoreBar score={move} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ScoreBar({ score }: { score: Score }) {
  return (
    <span
      aria-hidden
      title={describe(score)}
      className="flex h-5 min-w-0 flex-1 overflow-hidden rounded-sm border border-line"
    >
      {PARTS.map(({ key, className }, i) => {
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
