/** Glyphs for the PGN numeric annotations we show beside a move. */
const GLYPHS: Record<number, { glyph: string; label: string }> = {
  1: { glyph: '!', label: 'good move' },
  2: { glyph: '?', label: 'mistake' },
  3: { glyph: '!!', label: 'brilliant move' },
  4: { glyph: '??', label: 'blunder' },
  5: { glyph: '!?', label: 'interesting move' },
  6: { glyph: '?!', label: 'dubious move' },
  7: { glyph: '□', label: 'only move' },
  10: { glyph: '=', label: 'equal' },
  13: { glyph: '∞', label: 'unclear' },
  14: { glyph: '⩲', label: 'slightly better for White' },
  15: { glyph: '⩱', label: 'slightly better for Black' },
  16: { glyph: '±', label: 'better for White' },
  17: { glyph: '∓', label: 'better for Black' },
  18: { glyph: '+−', label: 'winning for White' },
  19: { glyph: '−+', label: 'winning for Black' },
};

const BY_GLYPH = new Map(
  Object.entries(GLYPHS).map(([nag, { glyph }]) => [glyph, Number(nag)]),
);

export function nagGlyph(nag: number): string {
  return GLYPHS[nag]?.glyph ?? `$${nag}`;
}

export function nagLabel(nag: number): string {
  return GLYPHS[nag]?.label ?? `annotation ${nag}`;
}

/** Read "!?", "+-", "±"… ASCII and typographic minus signs both work. */
export function parseNagGlyph(text: string): number | undefined {
  return BY_GLYPH.get(text.replace(/[-–]/g, '−'));
}
