import { Fragment, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { TrashIcon } from '@phosphor-icons/react';

import {
  moveLabel,
  moveNumber,
  pathTo,
  type MoveNode,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';
import { nagGlyph } from '@/lib/chess/nags';
import { commentText } from '@/lib/chess/pgn';
import { cn } from '@/lib/utils';

import { MoveToken, type MoveMark, type MoveTokenState } from './move-token';

type MoveListProps = {
  tree: MoveTree;
  currentId: NodeId;
  onSelect: (id: string) => void;
  /** Shown on the first of the player's own moves in a line. */
  onDelete?: (id: string) => void;
  /** A move still to be guessed, at the end of the main line. */
  hidden?: Pick<MoveNode, 'ply'>;
  /** What a review thought of moves, by node id. */
  marks?: ReadonlyMap<string, MoveMark>;
  className?: string;
};

/**
 * A row for each move: number, White, Black. Comments and variations take the
 * whole width under the move they belong to, and variations wrap.
 */
export function MoveList({
  tree,
  currentId,
  onSelect,
  onDelete,
  hidden,
  marks,
  className,
}: MoveListProps) {
  const list = useRef<HTMLDivElement>(null);
  const played = useMemo(
    () => new Set(pathTo(tree, currentId).map((n) => n.id)),
    [tree, currentId],
  );

  // Keep the current move in view, scrolling this panel and not the page. Other
  // panels opening and closing change how much of it shows.
  useEffect(() => {
    const panel = list.current;
    if (!panel) return;
    const follow = () => {
      const token = panel.querySelector<HTMLElement>('[aria-current]');
      if (!token) {
        panel.scrollTop = 0;
        return;
      }
      const box = panel.getBoundingClientRect();
      const at = token.getBoundingClientRect();
      if (at.top < box.top + 8) panel.scrollTop -= box.top + 8 - at.top;
      else if (at.bottom > box.bottom - 8) {
        panel.scrollTop += at.bottom - box.bottom + 8;
      }
    };
    follow();
    if (typeof ResizeObserver === 'undefined') return;
    let height = panel.clientHeight;
    const observer = new ResizeObserver(() => {
      if (panel.clientHeight === height) return;
      height = panel.clientHeight;
      follow();
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [currentId]);

  const stateOf = (node: MoveNode, inVariation: boolean): MoveTokenState => {
    if (node.id === currentId) return 'current';
    if (inVariation) return 'variation';
    return played.has(node.id) ? 'played' : 'ahead';
  };
  const glyphsOf = (node: MoveNode) => node.nags?.map(nagGlyph).join('');

  const renderVariations = (nodes: MoveNode[]) =>
    nodes.map((node) => (
      <div
        key={node.id}
        className="my-1.5 ml-3 border-l-2 border-line-strong pl-2.5 leading-7"
      >
        {renderVariation([node])}
      </div>
    ));

  /** One line of moves, wrapping. `nodes[0]` leads; the rest branch off. */
  const renderVariation = (start: MoveNode[]) => {
    const out: ReactNode[] = [];
    let siblings = start;
    let numbered = true;
    let wasUser = false;
    while (siblings.length) {
      const [node, ...alternatives] = siblings;
      const comment = node.comment && commentText(node.comment);
      const opening = node.startingComment && commentText(node.startingComment);
      const isUser = node.source === 'user';
      out.push(
        <Fragment key={node.id}>
          {opening && <Comment>{opening}</Comment>}
          <span className="whitespace-nowrap">
            <MoveToken
              state={stateOf(node, true)}
              san={node.san}
              number={
                numbered || opening || node.ply % 2 === 1
                  ? moveNumber(node)
                  : undefined
              }
              glyphs={glyphsOf(node)}
              onClick={() => onSelect(node.id)}
            />
            {isUser && !wasUser && <UserMark node={node} onDelete={onDelete} />}
          </span>{' '}
          {comment && <Comment>{comment}</Comment>}
          {renderVariations(alternatives)}
        </Fragment>,
      );
      numbered = !!comment || alternatives.length > 0;
      wasUser = isUser;
      siblings = node.children;
    }
    return out;
  };

  const renderRows = () => {
    const out: ReactNode[] = [];
    let white: ReactNode;
    const row = (ply: number, black?: ReactNode) => {
      out.push(
        <div
          key={`row-${ply}`}
          className="grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-x-1"
        >
          <span
            aria-hidden
            className="pr-2 text-right font-mono text-data text-muted-foreground"
          >
            {Math.ceil(ply / 2)}
          </span>
          {white ?? <Elsewhere />}
          {black ?? <span />}
        </div>,
      );
      white = undefined;
    };

    let siblings = tree.root;
    let wasUser = false;
    let last = 0;
    while (siblings.length) {
      const [node, ...alternatives] = siblings;
      const comment = node.comment && commentText(node.comment);
      const opening = node.startingComment && commentText(node.startingComment);
      const isUser = node.source === 'user';
      const cell = (
        <span className="flex min-w-0 items-center">
          <MoveToken
            state={stateOf(node, false)}
            san={node.san}
            number={moveNumber(node)}
            quietNumber
            glyphs={glyphsOf(node)}
            mark={marks?.get(node.id)}
            className="min-w-0 flex-1 px-2 py-1 text-left text-[15px]"
            onClick={() => onSelect(node.id)}
          />
          {isUser && !wasUser && <UserMark node={node} onDelete={onDelete} />}
        </span>
      );
      if (opening) {
        if (white) row(node.ply - 1, <Elsewhere />);
        out.push(
          <p key={`opening-${node.id}`} className="px-2 py-1">
            <Comment>{opening}</Comment>
          </p>,
        );
      }
      if (node.ply % 2 === 1) white = cell;
      else row(node.ply, cell);
      if (comment || alternatives.length) {
        if (white) {
          row(node.ply, siblings[0].children.length > 0 && <Elsewhere />);
        }
        out.push(
          <div key={`under-${node.id}`} className="py-1 pr-1 pl-2">
            {comment && (
              <p>
                <Comment>{comment}</Comment>
              </p>
            )}
            {renderVariations(alternatives)}
          </div>,
        );
      }
      last = node.ply;
      wasUser = isUser;
      siblings = node.children;
    }
    if (hidden) {
      const cell = (
        <span className="px-1">
          <HiddenMove ply={hidden.ply} />
        </span>
      );
      if (hidden.ply % 2 === 1) {
        white = cell;
        row(hidden.ply);
      } else row(hidden.ply, cell);
    } else if (white) row(last);
    return out;
  };

  return (
    <div
      ref={list}
      role="group"
      aria-label="Moves"
      // Relative, or the hidden text in it makes the page longer.
      className={cn('relative overflow-y-auto', className)}
    >
      {tree.comment && (
        <p className="px-2 pb-1">
          <Comment>{commentText(tree.comment)}</Comment>
        </p>
      )}
      {renderRows()}
    </div>
  );
}

/** The other move of this pair is in another row. */
function Elsewhere() {
  return (
    <span aria-hidden className="px-2 font-mono text-muted-foreground">
      …
    </span>
  );
}

/** Where the next move goes once it's guessed (B5). Nothing to press. */
export function HiddenMove({ ply }: Pick<MoveNode, 'ply'>) {
  return (
    <span className="rounded-sm bg-raised px-1 py-px font-mono font-semibold whitespace-nowrap text-muted-foreground">
      {moveNumber({ ply })}?
      <span className="sr-only select-none"> (yours to guess)</span>
    </span>
  );
}

function Comment({ children }: { children: ReactNode }) {
  return <span className="text-body text-dim">{children} </span>;
}

function UserMark({
  node,
  onDelete,
}: {
  node: MoveNode;
  onDelete?: (id: string) => void;
}) {
  return (
    <>
      <span className="ml-1 rounded-sm bg-line-soft px-1.5 py-0.5 text-overline text-dim">
        yours
      </span>
      {onDelete && (
        <button
          type="button"
          aria-label={`Delete your move ${moveLabel(node)}`}
          onClick={() => onDelete(node.id)}
          className="ml-0.5 rounded-sm p-1 align-middle text-muted-foreground hover:bg-selection hover:text-error"
        >
          <TrashIcon size={14} aria-hidden />
        </button>
      )}
    </>
  );
}
