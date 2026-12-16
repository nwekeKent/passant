import { START_FEN } from '@/lib/chess/position';
import {
  checkFen,
  checkSetup,
  setupFromFen,
  type Setup,
} from '@/lib/chess/setup';
import type { StartSource } from '@/lib/parser';

/** What's chosen as the starting position, with every option's own input. */
export type StartChoice = {
  source: StartSource;
  fenText: string;
  setup: Setup;
};

export const newStart = (source: StartSource): StartChoice => ({
  source,
  fenText: '',
  setup: setupFromFen(START_FEN),
});

/** The position the moves are read from, or why there isn't one yet. */
export function resolveStart(
  { source, fenText, setup }: StartChoice,
  continueFrom = START_FEN,
): { fen: string } | { error: string } {
  switch (source) {
    case 'initial':
      return { fen: START_FEN };
    case 'continued':
      return { fen: continueFrom };
    case 'fen':
      return checkFen(fenText);
    case 'setup':
      return checkSetup(setup);
  }
}
