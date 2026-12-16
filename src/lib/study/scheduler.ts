import { createEmptyCard, fsrs, type Card as FsrsCard } from 'ts-fsrs';

import type { FsrsState } from '@/lib/db';

import { startOfTomorrow } from './day';

/** Again, Hard, Good, Easy. The numbers are FSRS's own. */
export type Grade = 1 | 2 | 3 | 4;

export const GRADES: readonly { grade: Grade; name: string }[] = [
  { grade: 1, name: 'Again' },
  { grade: 2, name: 'Hard' },
  { grade: 3, name: 'Good' },
  { grade: 4, name: 'Easy' },
];

const DAY = 86_400_000;

// Without short-term steps every card comes back on another day, so a session
// shows each one once and ends. No fuzz: the date matches the button.
const schedulers = new Map<number, ReturnType<typeof fsrs>>();

/** How likely a card should be remembered when it comes back. */
export const DEFAULT_RETENTION = 0.9;

function schedulerFor(retention: number) {
  let scheduler = schedulers.get(retention);
  if (!scheduler) {
    scheduler = fsrs({
      request_retention: retention,
      enable_short_term: false,
      enable_fuzz: false,
    });
    schedulers.set(retention, scheduler);
  }
  return scheduler;
}

function toFsrs({ lastReview, due, state, ...rest }: FsrsState): FsrsCard {
  return {
    ...createEmptyCard(new Date(due)),
    ...rest,
    state: state as FsrsCard['state'],
    last_review: lastReview === undefined ? undefined : new Date(lastReview),
  };
}

function fromFsrs(card: FsrsCard): FsrsState {
  return {
    due: card.due.getTime(),
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    ...(card.last_review && { lastReview: card.last_review.getTime() }),
  };
}

/** A card that hasn't been practised. First due tomorrow. */
export function newCardState(now: number): FsrsState {
  return fromFsrs(createEmptyCard(new Date(startOfTomorrow(now))));
}

export function review(
  state: FsrsState,
  grade: Grade,
  now: number,
  retention = DEFAULT_RETENTION,
): FsrsState {
  return fromFsrs(
    schedulerFor(retention).next(toFsrs(state), new Date(now), grade).card,
  );
}

/** "1 day", "3 weeks": how long until it comes back after each grade. */
export function previewIntervals(
  state: FsrsState,
  now: number,
  retention = DEFAULT_RETENTION,
): Record<Grade, string> {
  const label = (grade: Grade) =>
    formatDays(
      Math.round((review(state, grade, now, retention).due - now) / DAY),
    );
  return { 1: label(1), 2: label(2), 3: label(3), 4: label(4) };
}

export function formatDays(days: number): string {
  const [count, unit] =
    days < 14
      ? [days, 'day']
      : days < 60
        ? [Math.round(days / 7), 'week']
        : days < 730
          ? [Math.round(days / 30.44), 'month']
          : [Math.round(days / 365.25), 'year'];
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}
