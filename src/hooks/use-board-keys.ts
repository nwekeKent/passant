import { useEffect, useRef } from 'react';

export type BoardKeyHandlers = {
  onPrevious: () => void;
  onNext: () => void;
  onEnterVariation: () => void;
  onLeaveVariation: () => void;
  onStart: () => void;
  onEnd: () => void;
};

const HANDLER_BY_KEY: Record<string, keyof BoardKeyHandlers> = {
  ArrowLeft: 'onPrevious',
  ArrowRight: 'onNext',
  ArrowDown: 'onEnterVariation',
  ArrowUp: 'onLeaveVariation',
  Home: 'onStart',
  End: 'onEnd',
};

/** Places where arrow keys already mean something else. */
const KEEPS_ARROWS =
  'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="slider"]';

/** Step through a move tree with the arrow keys, Home and End. */
export function useBoardKeys(handlers: BoardKeyHandlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const name = HANDLER_BY_KEY[event.key];
      if (!name || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }
      if (
        event.target instanceof Element &&
        event.target.closest(KEEPS_ARROWS)
      ) {
        return;
      }
      event.preventDefault();
      latest.current[name]();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
