# Passant

Read chess books with the board following along.

Open an EPUB or paste moves from a PDF, and every move becomes clickable: the board jumps to that position, variations branch and come back, and the positions you save become notes and spaced-repetition practice. Local-first, no account needed.

> Status: Phase 1 (board core and Analysis). See the docs below, then [`docs/ROADMAP.md`](docs/ROADMAP.md) for the build order.

## Docs

| Doc | What it covers |
|---|---|
| [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) | The why, goals and non-goals, the five tabs, features by version |
| [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | Light and dark tokens, typography, components, layout |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Starter conventions, then Passant: data model, notation parser, EPUB pipeline, engine, services |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Behaviour and acceptance criteria for every feature |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Phased build plan |
| [`CLAUDE.md`](CLAUDE.md) | Rules and conventions for working in this repo |

## Stack

Vite · React · TypeScript · TanStack Router and Query · Tailwind v4 · shadcn/ui · [chessground](https://github.com/lichess-org/chessground) and [chessops](https://github.com/niklasf/chessops) from Lichess · Stockfish (WebAssembly, multi-threaded) · Dexie (IndexedDB) · ts-fsrs · Vitest · Storybook · Playwright

Built from [`react-tanstack-starter`](https://github.com/nwekeKent/react-tanstack-starter).

## Getting started

```bash
pnpm install
pnpm dev        # http://localhost:5173
```

The app must be served with cross-origin isolation headers for the multi-threaded engine. Phase 0 of the roadmap adds them to the dev and preview servers (see `docs/ARCHITECTURE.md` §12).

## License

[GPL-3.0](LICENSE), as required by chessground.
