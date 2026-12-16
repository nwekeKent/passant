import { useEffect, useState, type RefObject } from 'react';

/** Text selected inside an element, kept up to date. */
export function useSelectedText(element: RefObject<HTMLElement | null>) {
  const [text, setText] = useState('');
  useEffect(() => {
    const update = () => {
      const selection = document.getSelection();
      const inside =
        selection?.rangeCount &&
        element.current?.contains(
          selection.getRangeAt(0).commonAncestorContainer,
        );
      setText(inside ? selection.toString().trim() : '');
    };
    document.addEventListener('selectionchange', update);
    return () => document.removeEventListener('selectionchange', update);
  }, [element]);
  return text;
}
