import { endOfDay, startOfTomorrow } from './day';
import {
  formatDays,
  newCardState,
  previewIntervals,
  review,
  type Grade,
} from './scheduler';

const now = new Date(2026, 11, 16, 15, 30).getTime();
const DAY = 86_400_000;

describe('scheduler', () => {
  it('starts new cards tomorrow', () => {
    expect(new Date(startOfTomorrow(now))).toEqual(new Date(2026, 11, 17));
    expect(endOfDay(now)).toBe(startOfTomorrow(now) - 1);
    expect(newCardState(now)).toMatchObject({
      due: startOfTomorrow(now),
      reps: 0,
    });
  });

  it('brings a card back later the better it went, never the same day', () => {
    const state = newCardState(now - DAY);
    const due = ([1, 2, 3, 4] as Grade[]).map(
      (grade) => review(state, grade, now).due,
    );
    expect(due[0]).toBeGreaterThan(endOfDay(now));
    expect([...due].sort((a, b) => a - b)).toEqual(due);
    expect(new Set(due).size).toBe(4);
  });

  it('promises the interval it then uses', () => {
    let state = newCardState(now - DAY);
    let at = now;
    for (const grade of [3, 3, 1, 4] as Grade[]) {
      const promised = previewIntervals(state, at)[grade];
      state = review(state, grade, at);
      expect(formatDays(Math.round((state.due - at) / DAY))).toBe(promised);
      at = state.due;
    }
    expect(state.reps).toBe(4);
    expect(state.lapses).toBe(1);
  });

  it('comes back sooner when more should be remembered', () => {
    const state = review(newCardState(now - DAY), 3, now);
    const due = (retention: number) =>
      review(state, 3, state.due, retention).due;
    expect(due(0.95)).toBeLessThan(due(0.9));
    expect(due(0.8)).toBeGreaterThan(due(0.9));
  });

  it('writes intervals in words', () => {
    expect([1, 13, 21, 90, 800].map(formatDays)).toEqual([
      '1 day',
      '13 days',
      '3 weeks',
      '3 months',
      '2 years',
    ]);
  });
});
