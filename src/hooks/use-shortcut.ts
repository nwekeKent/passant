import { useEffect, useRef } from 'react';

/** Places where a letter is typed, or where the keyboard belongs to others. */
const KEEPS_LETTERS =
  'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="alertdialog"]';

/** Run something on a single key, unless the user is typing. */
export function useShortcut(key: string, run: () => void) {
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== key || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) {
        return;
      }
      if (
        event.target instanceof Element &&
        event.target.closest(KEEPS_LETTERS)
      ) {
        return;
      }
      event.preventDefault();
      latest.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [key]);
}
