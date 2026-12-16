import { useEffect, type RefObject } from 'react';

/**
 * Scroll the current move into view whenever `when` changes. Only inside the
 * book's own scroller: on a phone the board must stay where it is.
 */
export function useKeepInView(
  scroller: RefObject<HTMLElement | null>,
  when: unknown,
) {
  useEffect(() => {
    const box = scroller.current;
    const move = box?.querySelector('[aria-current="true"]');
    if (!box || !move || box.scrollHeight <= box.clientHeight) return;
    const outer = box.getBoundingClientRect();
    const inner = move.getBoundingClientRect();
    if (inner.top < outer.top + 40 || inner.bottom > outer.bottom - 40) {
      box.scrollBy({ top: inner.top - outer.top - outer.height / 3 });
    }
  }, [scroller, when]);
}
