import type { PromotionPiece } from './promotion-picker';

const ROLES: Record<PromotionPiece, string> = {
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
};

/**
 * A single piece from the board's own piece set. Its stylesheet only matches
 * chessground's <piece> element, which React doesn't know, hence the markup.
 */
export function PieceImage({
  piece,
  color,
}: {
  piece: PromotionPiece;
  color: 'white' | 'black';
}) {
  return (
    <span
      className="cg-wrap [&_piece]:size-full"
      dangerouslySetInnerHTML={{
        __html: `<piece class="${ROLES[piece]} ${color}"></piece>`,
      }}
    />
  );
}
