/** An evaluation from White's side: centipawns, or moves to mate. */
export type Score = { cp: number } | { mate: number };

/** "+0.34", "−1.20", "0.00", "#3", "#−3". */
export function formatScore(score: Score): string {
  if ('mate' in score)
    return `#${score.mate < 0 ? '−' : ''}${Math.abs(score.mate)}`;
  const sign = score.cp > 0 ? '+' : score.cp < 0 ? '−' : '';
  return sign + (Math.abs(score.cp) / 100).toFixed(2);
}

/** "0.3", "12", "#3": the size only, for where it's clear who is ahead. */
export function shortScore(score: Score): string {
  if ('mate' in score) return `#${Math.abs(score.mate)}`;
  const pawns = Math.abs(score.cp) / 100;
  return pawns < 9.95 ? pawns.toFixed(1) : pawns.toFixed(0);
}

/** White's share of the eval bar, 0–1. Same curve as Lichess's win chances. */
export function winShare(score: Score): number {
  if ('mate' in score) return score.mate > 0 ? 1 : 0;
  return 1 / (1 + Math.exp(-0.00368208 * score.cp));
}

export function describeScore(score: Score): string {
  const value = 'mate' in score ? score.mate : score.cp;
  const side = value > 0 ? 'White' : 'Black';
  if ('mate' in score) return `${side} mates in ${Math.abs(score.mate)}`;
  const size = Math.abs(score.cp);
  if (size < 25) return 'equal';
  if (size < 80) return `slight advantage for ${side}`;
  if (size < 200) return `advantage for ${side}`;
  return `${side} is winning`;
}
