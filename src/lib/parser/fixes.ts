export type Fixes = Record<number, string | null>;

/**
 * Fixes are stored by where their token starts. When the text is edited, move
 * the ones after the edit along and drop those the edit touched.
 */
export function shiftFixes(fixes: Fixes, before: string, after: string): Fixes {
  const shortest = Math.min(before.length, after.length);
  let prefix = 0;
  while (prefix < shortest && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < shortest - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix++;
  }
  const editEnd = before.length - suffix;
  const shift = after.length - before.length;

  const result: Fixes = {};
  for (const [key, fix] of Object.entries(fixes)) {
    const start = Number(key);
    const end = start + /^\S*/.exec(before.slice(start))![0].length;
    // An edit right up against the token may have changed it, unless what's
    // there now is still a space or nothing.
    const untouched =
      end < prefix || (end === prefix && !/^\S/.test(after.slice(end)));
    if (untouched) result[start] = fix;
    else if (start >= editEnd) result[start + shift] = fix;
  }
  return result;
}
