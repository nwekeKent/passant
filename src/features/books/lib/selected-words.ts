import type { PlacedWord } from '@/lib/parser';

/** Far more than a page of text. Measuring more would only take time. */
const MAX_WORDS = 3000;

/** A real table's columns are pulled apart, however tightly it's set. */
const APART = 1000;

/** The words selected on the page, with where each one is printed. */
export function selectedWords(): PlacedWord[] {
  const selection = document.getSelection();
  if (!selection?.rangeCount) return [];
  const range = selection.getRangeAt(0);
  const walker = document.createTreeWalker(
    range.commonAncestorContainer,
    NodeFilter.SHOW_TEXT,
  );
  const words: PlacedWord[] = [];
  const measure = document.createRange();
  let node: Node | null =
    range.commonAncestorContainer instanceof Text
      ? range.commonAncestorContainer
      : walker.nextNode();
  for (; node && words.length < MAX_WORDS; node = walker.nextNode()) {
    if (!range.intersectsNode(node)) continue;
    // Labels for screen readers aren't printed on the page.
    if (node.parentElement?.closest('.sr-only')) continue;
    const cell = node.parentElement?.closest('td, th');
    const shift =
      cell instanceof HTMLTableCellElement ? cell.cellIndex * APART : 0;
    const text = node.textContent ?? '';
    const from = node === range.startContainer ? range.startOffset : 0;
    const to = node === range.endContainer ? range.endOffset : text.length;
    for (const match of text.slice(from, to).matchAll(/\S+/g)) {
      measure.setStart(node, from + match.index);
      measure.setEnd(node, from + match.index + match[0].length);
      const { left, right, top, bottom } = measure.getBoundingClientRect();
      if (right > left) {
        words.push({
          text: match[0],
          left: left + shift,
          right: right + shift,
          top,
          bottom,
        });
      }
    }
  }
  return words;
}
