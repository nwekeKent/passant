/**
 * How puzzles are grouped (P1). Plain data with no imports, because
 * scripts/build-puzzles.mjs runs it in Node as it is. Changing it means
 * building the pool again.
 */

/** Levels by Lichess puzzle rating, easiest first. */
export const LEVELS = [
  { id: 'beginner', name: 'Beginner', from: 0, range: 'under 1200' },
  { id: 'easy', name: 'Easy', from: 1200, range: '1200–1499' },
  { id: 'medium', name: 'Medium', from: 1500, range: '1500–1799' },
  { id: 'hard', name: 'Hard', from: 1800, range: '1800–2099' },
  { id: 'expert', name: 'Expert', from: 2100, range: '2100 and up' },
] as const;

export type LevelId = (typeof LEVELS)[number]['id'];

/** Topics by group. The ids are Lichess's theme names. */
export const TOPIC_GROUPS = [
  {
    name: 'Tactics',
    topics: [
      { id: 'fork', name: 'Fork' },
      { id: 'pin', name: 'Pin' },
      { id: 'skewer', name: 'Skewer' },
      { id: 'discoveredAttack', name: 'Discovered attack' },
      { id: 'doubleCheck', name: 'Double check' },
      { id: 'deflection', name: 'Deflection' },
      { id: 'attraction', name: 'Attraction' },
      { id: 'sacrifice', name: 'Sacrifice' },
      { id: 'trappedPiece', name: 'Trapped piece' },
      { id: 'hangingPiece', name: 'Hanging piece' },
      { id: 'quietMove', name: 'Quiet move' },
    ],
  },
  {
    name: 'Checkmates',
    topics: [
      { id: 'mateIn1', name: 'Mate in 1' },
      { id: 'mateIn2', name: 'Mate in 2' },
      { id: 'mateIn3', name: 'Mate in 3' },
      { id: 'backRankMate', name: 'Back rank mate' },
      { id: 'smotheredMate', name: 'Smothered mate' },
    ],
  },
  {
    name: 'Endgames',
    topics: [
      { id: 'pawnEndgame', name: 'Pawn endgame' },
      { id: 'knightEndgame', name: 'Knight endgame' },
      { id: 'bishopEndgame', name: 'Bishop endgame' },
      { id: 'rookEndgame', name: 'Rook endgame' },
      { id: 'queenEndgame', name: 'Queen endgame' },
      { id: 'promotion', name: 'Promotion' },
      { id: 'zugzwang', name: 'Zugzwang' },
    ],
  },
  {
    name: 'Game phase',
    topics: [
      { id: 'opening', name: 'Opening' },
      { id: 'middlegame', name: 'Middlegame' },
      { id: 'endgame', name: 'Endgame' },
    ],
  },
  {
    name: 'Attack and defence',
    topics: [
      { id: 'kingsideAttack', name: 'Kingside attack' },
      { id: 'exposedKing', name: 'Exposed king' },
      { id: 'defensiveMove', name: 'Defensive move' },
    ],
  },
] as const;

export type TopicId = (typeof TOPIC_GROUPS)[number]['topics'][number]['id'];

export type Topic = { id: TopicId; name: string };

export const TOPICS: readonly Topic[] = TOPIC_GROUPS.flatMap(
  (group): readonly Topic[] => group.topics,
);
