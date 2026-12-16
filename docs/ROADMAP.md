# Passant — Roadmap

Work through the phases **in order**. Each phase ends with something usable and a demo-able state. Feature IDs refer to `FEATURES.md`.

## Phase 0 — Foundations
- Create the repo from `nwekeKent/react-tanstack-starter`; rename to `passant`; set the licence to GPL-3.0.
- Replace the starter theme with the tokens in `DESIGN_SYSTEM.md §2.6`; self-host the three fonts.
- App shell: left nav with the five tabs, icon rail variant, phone bottom tabs, header, toast region, `aria-live` region.
- Theme switching (light / dark / system) and accent setting (X2).
- Dexie schema v1 and the export/import skeleton (X4).
- Storybook "Foundations" page: colours in both themes, type scale, buttons, cards, tags.
- CI: lint, type-check, unit, Storybook tests.
- Cross-origin isolation headers (`ARCHITECTURE.md §12`) in Vite dev and preview, Storybook, and the host config. Add a startup check that logs whether `crossOriginIsolated` is true.

**Exit:** the empty app runs, all five tabs route to placeholder screens, both themes pass the contrast checks, and `crossOriginIsolated` is true in dev and preview.

## Phase 1 — Board core and Analysis
- `lib/chess`: position wrapper, position key, move tree, PGN in/out — all unit-tested.
- `<Board>` (chessground, themed) and `<MiniBoard>`.
- MoveToken, MoveList, VariationPath components with stories.
- Paste a PGN (A1) and the game screen (A2) with keyboard navigation (B4 rules).
- Engine on demand (E1) with the multi-threaded Stockfish build, falling back to single-threaded when not isolated.

**Exit:** paste any PGN with variations, step through it by keyboard, turn the engine on and off.

## Phase 2 — Parser and paste
- `src/lib/parser` pipeline (`ARCHITECTURE.md §7`) running in a worker.
- Fixture corpus: start with at least 25 real messy snippets (page numbers, broken lines, figurines, "ex f4", German letters, nested variations, prose moves).
- Books data model (book → chapter → example) and the paste screen (B6) with starting positions (B7).
- A "paste-only" book can be created from the shelf.

**Exit:** paste moves copied from one of your PDFs, fix anything flagged, and step through them as a book example.

## Phase 3 — Reader, EPUB and PDF
- EPUB (B2) and PDF (B12) import, and the shelf (B1).
- Reading beside the board: select moves in the book, check them, play through them (B12).
- Opening tables laid out in columns (B12).
- Reader for EPUBs (B3): rendered chapter text with MoveTokens, board sync, hint tokens, font size, progress saving.
- Variations in the reader (B4) and guess the move (B5).
- Sample chapter (X1).

**Still open** (Phase 4 went first): opening tables in columns, clickable EPUB moves (B3, B4), guess the move (B5), sample chapter (X1). Notes must hide their arrows and text while a guess is pending.

**Exit:** open a real EPUB, read a chapter with the board following along, guess moves, and come back to the same move the next day.

## Phase 4 — Notes
- Save a position (N1) from the reader, paste preview and Analysis.
- Notes screen (N2) with tag and book filters.
- Notes for the current position shown on every board screen.

**Exit:** a note saved in a book appears when the same position comes up in an Analysis game.

## Phase 5 — Study, puzzles and Home
- FSRS scheduler and card creation (S2).
- Study session (S1) with grade buttons and keyboard shortcuts.
- Puzzles by level and topic (P1, P2); missed ones join the queue (P3).
- Home (H1) with Continue reading, Study due, Recently saved, and the empty state.

**Exit:** the full loop — read, save, practise the next day — works without an account.

## Phase 6 — Ship v1
- Settings (X3), full export/import round-trip test (X4).
- PWA and offline (X5); phone layouts (X6).
- Accessibility pass: keyboard-only run of every flow; axe clean in Storybook.
- Playwright flows from `ARCHITECTURE.md §13`.
- README: GIF of the reader, architecture diagram, design decisions (position-keyed notes, parser with legality check, local-first, engine hidden by default).
- Deploy to a static host.

**Exit:** v1 is live, installable, and usable offline.

## v2 — in this order
1. **AI cleanup** (B8) — biggest win for PDFs.
2. **Opening explorer** (A3) and cloud eval in E1.
3. **Find the game** (B11) and **diagram check** (B9).
4. **Game import** — Lichess (G1), Chess.com (G2).
5. **Background analysis** (G3) and **blunder cards** (S4).
6. **Author vs engine** (B10), **play it out** (E2), **tablebase** (E3).
7. **Tag/book drills** (S3), **search** (N3), **export to Lichess study** (L1).

## Later
See the "Later" list at the end of `FEATURES.md`.
