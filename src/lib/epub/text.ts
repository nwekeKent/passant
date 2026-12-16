import { clean } from '@/lib/parser/clean';
import { looksLikeMove } from '@/lib/parser/normalise';

import type { BookElement, BookNode, BookTag } from './content';

/** A section's content with every piece of text's place in `SectionText`. */
export type PlacedNode = PlacedText | PlacedElement;
export type PlacedText = { text: string; start: number };
export type PlacedElement = Omit<BookElement, 'children'> & {
  /** Where its text starts. */
  start: number;
  children: PlacedNode[];
  /** An opening table, with a line of play in each column. */
  openingTable?: boolean;
};

export type SectionText = {
  /** All the text, with a line for each paragraph, heading and so on. */
  text: string;
  /** Where the lines that are headings start. */
  headings: number[];
  nodes: PlacedNode[];
};

const INLINE = new Set<BookTag>(['strong', 'em', 'sub', 'sup', 'img', 'br']);

function movesIn(node: BookNode): number {
  return typeof node === 'string'
    ? clean(node)
        .text.split(/\s+|(?<=\d\.+)/)
        .filter((word) => looksLikeMove(word)).length
    : node.children.reduce((sum, child) => sum + movesIn(child), 0);
}

/** How many moves each cell has, row by row. */
function rowsOf(node: BookElement): number[][] {
  const elements = node.children.filter((c) => typeof c !== 'string');
  return node.tag === 'tr' ? [elements.map(movesIn)] : elements.flatMap(rowsOf);
}

/**
 * Whether a table sets lines of play side by side. Read across, as one game,
 * its moves would make no sense. A score sheet has one move in each cell, and
 * two in a row.
 */
function isOpeningTable(table: BookElement): boolean {
  return rowsOf(table).some(
    (cells) =>
      cells.filter((n) => n >= 2).length >= 2 ||
      cells.filter((n) => n >= 1).length >= 3,
  );
}

/**
 * Lay a section out as plain text for the parser, keeping track of where each
 * piece of it is, so moves found in the text can be drawn in place.
 */
export function placeText(nodes: BookNode[]): SectionText {
  let text = '';
  const headings: number[] = [];
  const breakLine = () => {
    if (text && !text.endsWith('\n')) text += '\n';
  };

  const place = (
    children: BookNode[],
    pre: boolean,
    quiet: boolean,
  ): PlacedNode[] =>
    children.map((node) => {
      if (typeof node === 'string') {
        const start = text.length;
        // Line breaks in the file mean nothing outside <pre>.
        // An opening table keeps its place but isn't read.
        text += quiet
          ? ' '.repeat(node.length)
          : pre
            ? node
            : node.replace(/\s/g, ' ');
        return { text: node, start };
      }
      const block = !INLINE.has(node.tag);
      if (block) breakLine();
      const start = text.length;
      if (/^h\d$/.test(node.tag)) headings.push(start);
      const openingTable = node.tag === 'table' && isOpeningTable(node);
      const placed = {
        ...node,
        ...(openingTable && { openingTable }),
        start,
        children: place(
          node.children,
          pre || node.tag === 'pre',
          quiet || openingTable,
        ),
      };
      if (node.tag === 'br') text += '\n';
      else if (block) breakLine();
      return placed;
    });

  const placed = place(nodes, false, false);
  return { text, headings, nodes: placed };
}
