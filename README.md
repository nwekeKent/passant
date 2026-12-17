# Passant

Read chess books with the board following along. Try it at [passant.vercel.app](https://passant.vercel.app).

![Pressing moves in a book while the board follows, then guessing the next one](docs/images/reader.gif)

Open an EPUB and press its moves, or select them in a PDF, and play through them beside the page. Variations branch and come back, and the positions you save become notes and spaced-repetition practice. It works offline, and there's no account and no server: your books never leave your device.

- **Books:** EPUB, PDF or pasted moves. Anything that can't be read is flagged for you to fix, never guessed.
- **Guess the move:** hides the rest of the game until you find the book's next move.
- **Notes:** tied to the position, so a note from a book turns up when the same position appears in a game.
- **Study:** saved positions come back on a schedule, along with 20,000 built-in puzzles by level and topic.
- **Games:** import yours from Lichess by username, or an opponent's, and see what they play in each position before you meet them.
- **Analysis:** paste a PGN, with Stockfish running in the browser when you ask for it.

## How it works

```mermaid
flowchart LR
  epub[EPUB] --> text[Text with positions]
  pdf[PDF] --> text
  paste[Pasted moves] --> parser
  text --> parser["Parser (worker)<br/>every move checked by chessops"]
  parser --> tree[Move tree]
  pgn[PGN] --> tree
  tree --> board["Board and moves<br/>(chessground)"]
  board --> notes["Notes<br/>keyed by position"]
  notes --> cards["Study cards<br/>(FSRS)"]
  puzzles[Built-in puzzles] --> cards
  engine["Stockfish (worker)"] -. when turned on .-> board
  tree & notes & cards --> db[("IndexedDB<br/>on your device")]
```

### Design decisions

- **Notes belong to positions, not to moves.** Everything is keyed by the position itself (FEN without the move counters), so the same position reached by another move order, in another book, finds the same notes.
- **The parser never guesses.** Book notation is messy: page numbers, broken lines, figurines, half-moves in prose. Each move is checked against the rules from the current position. One that isn't legal is marked unreadable and waits for you, because a wrong board is worse than a gap.
- **Local first.** Books, notes and reviews are in IndexedDB, and an export carries all of it to another device. Leaving out the server keeps copyrighted books private, and costs automatic sync.
- **The engine stays out of the way.** It's off until asked for, and can't be seen while you guess or solve.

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

```bash
pnpm test                    # unit tests
pnpm test:all                # and component tests in Storybook
pnpm build && pnpm test:e2e  # the main flows, offline included
```

## Hosting

`pnpm build` makes a static site in `dist/`. The host has to send two headers, or the engine falls back to one thread, and answer unknown paths with `index.html`. [`vercel.json`](vercel.json) does both for Vercel, and [`public/_headers`](public/_headers) sets the headers on Netlify and Cloudflare Pages. GitHub Pages can't send headers, so it isn't supported. Details in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) §12.

## License

[GPL-3.0](LICENSE), as required by chessground.
