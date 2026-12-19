# CLAUDE.md — Passant

## What this is

Passant is a **local-first chess study web app built around reading chess books**. Open an EPUB or PDF, or paste moves, and every move becomes clickable: the board follows along, variations branch and return, positions you save become notes and spaced-repetition practice. It uses Lichess's open-source board (`chessground`) and rules (`chessops`), Stockfish in the browser, and optional Lichess / Chess.com data. **No backend, no account required.**

Read these before writing code:

| Doc | What it covers |
|---|---|
| `docs/PRODUCT_SPEC.md` | The why, goals and non-goals, the five tabs, feature list by version |
| `docs/DESIGN_SYSTEM.md` | Light and dark tokens, type, components (MoveToken!), layout, screen notes |
| `docs/ARCHITECTURE.md` | Folder layout, routes, Dexie schema, chess core, **notation parser**, EPUB pipeline, services, engine |
| `docs/FEATURES.md` | Behaviour and acceptance criteria for every feature, by ID |
| `docs/ROADMAP.md` | Phased build plan. **Work through it in order.** |
| `docs/improvements.md` | Ideas, gaps found while building, and tidying for later. Add to it when you notice one |
| Wireframe canvas | "Passant — Chess Study App Wireframes" (visual reference; the design system wins on conflicts) |

## Template

`nwekeKent/react-tanstack-starter`: Vite, React, TypeScript, TanStack Router (file-based), Tailwind v4, shadcn/ui (Base UI), Vitest + Testing Library, Storybook, Husky, lint-staged, commitlint. Keep its tooling and conventions. **Keep `@tanstack/react-query`** — Passant calls Lichess, Chess.com and Open Library.

## Commands

```bash
pnpm install
pnpm dev            # http://localhost:5173
pnpm build          # vite build && tsc -b
pnpm preview        # production build (test PWA/offline here)
pnpm test           # unit tests
pnpm test:all       # unit + Storybook browser tests
pnpm test:e2e       # Playwright (run `pnpm build` first)
pnpm lint
pnpm type-check
pnpm format
pnpm format:check
pnpm storybook
```

## Non-negotiable rules

1. **Never put an illegal move on the board.** Every move from a parser, a paste, an EPUB or an AI suggestion is validated with chessops against the current position first. Anything that fails is shown as unreadable, never dropped silently and never guessed.
2. **Books and notes never leave the device.** No uploads. The only outbound hosts are the ones in `ARCHITECTURE.md §9`, every one of them optional. No analytics, no CDN fonts or scripts.
3. **The app works without any account or key.** Lichess, Chess.com and AI features are additions; every core flow (books, paste, notes, Study, PGN analysis with local engine) works without them and offline.
4. **Don't give away the answer.** The engine is off by default. With guess-the-move on, the next move must not be visible anywhere. Author-vs-engine flags appear only once the move is reached. Study answers appear only after the user answers.
5. **Positions are keyed by the position key** (FEN without move counters, `lib/chess/position-key.ts`). Notes, cards and game indexes all use it. Never key by move sequence.
6. **Pure logic is separate from UI.** Everything in `src/lib/` (chess core, parser, EPUB, engine, scheduling, services, db) is plain TypeScript with unit tests next to the file. Components stay thin.
7. **Heavy work runs off the main thread:** Stockfish, chapter parsing, bulk game analysis.
8. **Every parser change starts with a fixture** in `src/lib/parser/fixtures/` (input text + expected result).
9. **Follow the design system exactly.** Use tokens, never hex values in components. Moves are always monospace. One orange primary action per region. Both themes, every time.
10. **Accessibility:** moves are real `<button>`s, full keyboard navigation of the move tree, visible focus, `aria-label` on icon-only controls, live-region announcements for board changes, WCAG AA in both themes, never colour alone.
11. **Stay cross-origin isolated.** Multi-threaded Stockfish needs `COOP: same-origin` + `COEP: require-corp` on every response (dev, preview, Storybook, host). Don't add anything that breaks isolation: no third-party scripts, iframes or hot-linked images; fetch remote images into Blobs; use redirect (not popup) OAuth. See `ARCHITECTURE.md §12`.
12. **Respect external services:** all calls go through `lib/services/queue.ts` (one request at a time per host, 60 s back-off on 429) and responses are cached.

## Conventions

Follow the starter's `docs/ARCHITECTURE.md` (top half) for structure, and its Passant section (bottom half) for this app.

- **Features:** each tab is a feature in `src/features/<feature>/` (`home`, `study`, `analysis`, `books`, `notes`, `settings`, later `games`) with `pages/`, `components/`, `api/` data hooks, `hooks/` UI logic, `types.ts` and an `index.ts` barrel. Other features import it only through its barrel; routes import pages from `@/features/<feature>/pages`.
- **Pages and components never fetch.** They use the feature's `api/` hooks. Here "the backend" is Dexie: `api/` hooks wrap `useLiveQuery` and writes; remote calls (Lichess, Chess.com, Open Library, AI) also go through `api/` hooks backed by `src/lib/services/`.
- **Routes are thin:** a route file only renders a feature page (plus search-param validation). Board position lives in the URL (`?ply=` / `?node=`). Route list in `docs/ARCHITECTURE.md` §4.
- **Shared chess UI:** `src/components/chess/` (board, mini board, move token, move list, eval bar, variation path, guess prompt), props-only. Never draw a board by hand; use `<Board>` or `<MiniBoard>`.
- **Global UI state:** `src/store/` (`settings-store.ts`). Don't copy Dexie data into Zustand.
- **Icons:** Phosphor (`@phosphor-icons/react`), the `*Icon` exports, 18 px, `regular` weight (`fill` only for the active nav item). Not Lucide. See `DESIGN_SYSTEM.md §7`.
- **Naming:** kebab-case files and folders, named exports, `*-page.tsx` pages, `use-*.ts` hooks, `<feature>Keys` query-key factories.
- **Imports:** `@/` alias outside the current feature, relative paths inside it.
- **Formatting:** Prettier (single quotes, semicolons, trailing commas, width 80, Tailwind class sorter).
- **Commits:** Conventional Commits with the feature ID where there is one: `feat(parser): B6 skip page numbers`, `fix(books): B4 back to main line from nested variation`. Small, one logical change each.
- **Tests:** next to the code (`move-tree.test.ts`). Every `lib/` module gets unit tests (normal, edge, error). Every shared component gets a Storybook story in light and dark. Flows in `docs/FEATURES.md` get Playwright coverage by Phase 6.
- **Copy:** sentence case, verb-first buttons ("Keep reading", "Save position"). Say "engine disagrees", never "the author is wrong".

**Before finishing any change:** `pnpm type-check`, `pnpm lint`, `pnpm format:check`, `pnpm test`.

## Skills

Load the matching skill before starting, not after. These rules and the design system win where a skill disagrees.

| When | Skill |
|---|---|
| Logic in `src/lib/` (parser, cards, storage, services) | `tdd` |
| A bug that isn't obvious at first sight, or something slow | `diagnosing-bugs` |
| A new screen, once it renders | `design:design-critique` and `design:accessibility-review`, to critique it, not to restyle it |
| React components, data loading or bundle size | `vercel-react-best-practices` |
| A big or unclear choice, before planning | `grilling` |
| Before every merge | `code-review`, against `main`, with the feature's section in `docs/FEATURES.md` as the spec. Fix or answer its findings first |

Skip them for small edits, copy and docs. If a skill isn't installed, say so and carry on.

## Definition of done (per feature)

- [ ] All acceptance criteria for its ID in `FEATURES.md` pass
- [ ] Matches `DESIGN_SYSTEM.md` in **both** themes
- [ ] Unit tests for its logic; `pnpm test`, `pnpm lint`, `pnpm type-check` clean
- [ ] Works offline in the production build (or shows a clear "needs a connection" state if it can't)
- [ ] Keyboard-only usable; no axe violations
- [ ] No hex values or ad-hoc fonts in components
- [ ] `code-review` run, and its findings fixed or answered
- [ ] Export/import still round-trips if the feature adds or changes stored data (schema migration included)

## When unsure

Prefer the simplest thing that satisfies `FEATURES.md`. If a library in `ARCHITECTURE.md` doesn't work with the current Vite or React versions, pick the closest alternative that keeps rules 1–3 and 11, and note the swap in the commit body. If a parser case is ambiguous, leave the token unreadable and offer choices rather than guessing.
