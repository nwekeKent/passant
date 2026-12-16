export function startOfTomorrow(now: number): number {
  const date = new Date(now);
  date.setHours(24, 0, 0, 0);
  return date.getTime();
}

export function startOfDay(now: number): number {
  return new Date(now).setHours(0, 0, 0, 0);
}

/** End of the local day, so everything due "today" counts. */
export function endOfDay(now: number): number {
  return startOfTomorrow(now) - 1;
}
