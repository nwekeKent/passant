import { Button } from '@/components/ui/button';
import {
  getNode,
  moveLabel,
  variationRoots,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';

type VariationPathProps = {
  tree: MoveTree;
  currentId: NodeId;
  /** Extra context on the main line, e.g. "page 87". */
  meta?: string;
  onBackToMainLine: () => void;
};

/** Where you are: on the main line, or inside which variations. */
export function VariationPath({
  tree,
  currentId,
  meta,
  onBackToMainLine,
}: VariationPathProps) {
  const node = getNode(tree, currentId);
  const variations = variationRoots(tree, currentId);
  const where = node ? `move ${Math.ceil(node.ply / 2)}` : 'start';

  return (
    <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2 text-meta text-dim">
      <p>
        {variations.length === 0 ? (
          <>
            <strong className="font-semibold text-foreground">Main line</strong>
            {` · ${where}`}
            {meta && ` · ${meta}`}
          </>
        ) : (
          <>
            Main line
            {variations.map((root) => (
              <span key={root.id}>
                {' › '}
                <span className="font-mono font-semibold text-foreground">
                  {moveLabel(root)}
                </span>
              </span>
            ))}
            {' (variation)'}
          </>
        )}
      </p>
      {variations.length > 0 && (
        <Button size="sm" className="ml-auto" onClick={onBackToMainLine}>
          Back to main line
        </Button>
      )}
    </div>
  );
}
