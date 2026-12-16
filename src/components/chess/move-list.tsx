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

import { MoveToken, type MoveTokenState } from './move-token';

type MoveListProps = {
  tree: MoveTree;
  currentId: NodeId;
  onSelect: (id: string) => void;
  /** Shown on the first of the player's own moves in a line. */
  onDelete?: (id: string) => void;
  /** A move still to be guessed, at the end of the main line. */
  hidden?: Pick<MoveNode, 'ply'>;
  className?: string;
};

/** Numbered moves, wrapping, with variations as indented blocks. */
export function MoveList({
  tree,
  currentId,
  onSelect,
  onDelete,
  hidden,
  className,
}: MoveListProps) {
  const list = useRef<HTMLDivElement>(null);
  const played = useMemo(
    () => new Set(pathTo(tree, currentId).map((n) => n.id)),
    [tree, currentId],
  );

  // Keep the current move in view, scrolling this panel and not the page.
  useEffect(() => {
    const panel = list.current;
    if (!panel) return;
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
  }, [currentId]);

  const token = (node: MoveNode, inVariation: boolean, numbered: boolean) => {
    let state: MoveTokenState = 'ahead';
    if (node.id === currentId) state = 'current';
    else if (inVariation) state = 'variation';
    else if (played.has(node.id)) state = 'played';
    return (
      <MoveToken
        state={state}
        san={node.san}
        number={numbered || node.ply % 2 === 1 ? moveNumber(node) : undefined}
        glyphs={node.nags?.map(nagGlyph).join('')}
        onClick={() => onSelect(node.id)}
      />
    );
  };

  /** One line of moves; `nodes[0]` leads and the rest are its alternatives. */
  const renderLine = (start: MoveNode[], inVariation: boolean) => {
    const out: ReactNode[] = [];
    let siblings = start;
    let numbered = true;
    let wasUser = false;
    // A variation is drawn from its own first move, without its siblings.
    while (siblings.length) {
      const [node, ...alternatives] = siblings;
      const comment = node.comment && commentText(node.comment);
      const opening = node.startingComment && commentText(node.startingComment);
      const isUser = node.source === 'user';
      out.push(
        <Fragment key={node.id}>
          {opening && <Comment>{opening}</Comment>}
          <span className="whitespace-nowrap">
            {token(node, inVariation, numbered || !!opening)}
            {isUser && !wasUser && <UserMark node={node} onDelete={onDelete} />}
          </span>{' '}
          {comment && <Comment>{comment}</Comment>}
          {alternatives.map((alternative) => (
            <div
              key={alternative.id}
              className="my-1.5 ml-1 border-l-2 border-line-strong pl-2.5"
            >
              {renderLine([alternative], true)}
            </div>
          ))}
        </Fragment>,
      );
      numbered = !!comment || alternatives.length > 0;
      wasUser = isUser;
      siblings = node.children;
    }
    return out;
  };

  return (
    <div
      ref={list}
      role="group"
      aria-label="Moves"
      className={cn('overflow-y-auto leading-7', className)}
    >
      {tree.comment && <Comment>{commentText(tree.comment)}</Comment>}
      {renderLine(tree.root, false)}
      {hidden && <HiddenMove ply={hidden.ply} />}
    </div>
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
