# Passant — Product Spec

> A chess study web app built around reading chess books. The board follows along as you read, your notes stay attached to positions, and what you save comes back for practice.

---

## 1. The idea

Reading a chess book is slow and frustrating. You read a line of notation, set it up on a physical board, misplace a piece, reset, lose your place in the text, and by the time the position is right you've forgotten the author's point. Variations make it worse: you play out a sideline, then unwind back to the main line from memory.

**Passant** removes the board-setup step. Open an EPUB and press its moves, or select them in a PDF, and play through them beside the page. The board shows each position, variations branch and come back, and anything worth keeping becomes a note and later a practice card.

The name comes from *en passant*, "in passing": the app helps you pick up what a book teaches while you read.

## 2. Who it's for

1. **Me first.** A chess player who owns chess books, mostly PDFs and EPUBs, and wants to actually get through them.
2. **Portfolio reviewers.** Someone who opens the app for two minutes needs to see it working straight away, without an account or their own files. The sample chapter covers this.

## 3. Goals

- **Read with the board following along:** click any move in a book and the board is there.
- **Get any book in:** EPUB and PDF open directly; anything else goes through a forgiving paste box.
- **Think while reading:** guess-the-move, and an engine that stays hidden until asked for.
- **Keep what you learn:** notes attached to positions, so a note comes back wherever that position appears.
- **Remember it later:** saved positions become spaced-repetition practice.
- **Your own data, your own device:** local-first; no account needed to use any book feature.

## 4. Non-goals (v1)

- Not a place to play games. No online play, no engine matches outside "play out this position".
- Not a replacement for Lichess. Passant uses Lichess for the board, engine and data, and links out for anything Lichess already does well.
- No hosting or sharing of books. Books stay on the user's device; the public demo uses public-domain games only.
- No accounts, sync or backend in v1.
- No OCR (scanned PDFs need a text layer), no diagram photo recognition.
- Desktop first. Phone layouts exist for Study and reading, but the full reader is a desktop experience.

---

## 5. App structure

Five tabs, the same on desktop (left nav) and phone (bottom tabs):

| Tab | Route | What it's for |
|---|---|---|
| **Home** | `/` | What's next: continue reading at the exact move, practice due today, recently saved notes |
| **Study** | `/study` | Practice: saved positions and (later) your own mistakes come back on a schedule |
| **Analysis** | `/analysis` | Any game on a board: paste a PGN, or open one of your imported games |
| **Books** | `/books` | Shelf → reader → paste moves |
| **Notes** | `/notes` | Everything you've saved, by tag and by book |

Plus `/settings`. The welcome screen in the mockups is parked; it becomes a public landing page later. The app itself opens on Home, and an empty Home shows the ways to start (open a book, try the sample chapter, solve puzzles, paste moves).

## 6. Features by tab

Full behaviour and acceptance criteria are in `FEATURES.md`. Tags: **v1** first usable release, **v2** next, **later** backlog.

### Books (the core)
- **v1** Shelf with progress, and "continue at the exact move and page"
- **v1** EPUB import; chapters are processed when you open them
- **v1** Book structure: book → chapter → example, each example with a page number
- **v1** Reader: book text beside a live board, every move clickable, variations branch and return, keyboard navigation
- **v1** Paste moves: forgiving parser with a legality check, a chosen starting point, page-number skipping, inline flags for unreadable moves
- **v1** Guess the move: the book's next move is hidden until you try one
- **v2** AI cleanup for pastes the parser can't read (figurines, German letters, descriptive notation, prose)
- **v2** Book diagrams checked against the moves played
- **v2** Author-vs-engine flags, revealed only when you reach the move
- **v2** Find the full game behind a snippet in the Lichess masters database
- **later** Diagram photos; flag outdated theory against current master play

### Study
- **v1** Saved positions become FSRS-scheduled cards; daily queue with "find the move" and "recall the note" cards; any card opens at its source (book page or game)
- **v1** Puzzles by level and topic, built in and offline; the ones you miss join the queue
- **v2** Drill everything with one tag or one book
- **v2** Blunders from your own games join the queue
- **later** Learn openings and concepts: explore an opening's moves and ideas, then practise them on the same schedule. Study grows beyond puzzles and saved positions
- **later** Puzzles matched to a chapter; repertoire drills

### Analysis
- **v1** Paste a PGN; board, move tree with variations, on-demand engine; save a position as a note
- **v2** Lichess opening explorer (masters, Lichess database, your own games)
- **v2** Import your games: Lichess (OAuth) and Chess.com (username), incremental sync
- **v2** Background analysis of your games to find blunders
- **later** Plain-language explanations of mistakes, written from engine lines; stats

### Notes
- **v1** Save a position with a note, tags, arrows and highlights, linked to book and page
- **v1** Notes are attached to the position itself, so they resurface wherever it appears
- **v1** Browse by tag and by book
- **v2** Search across notes, tags and positions

### Everywhere
- **v1** Light (cream) and dark themes, plus "system"
- **v1** Installable PWA; reading and Study work offline
- **v1** Export everything as JSON and PGN
- **v2** Export a book chapter to a Lichess study
- **later** Sync between devices (Supabase)

---

## 7. Platform and stack

Built on the **`nwekeKent/react-tanstack-starter`** template. Details in `ARCHITECTURE.md`.

| Concern | Choice |
|---|---|
| Build / UI | Vite, React, TypeScript |
| Routing | TanStack Router (file-based, code-split per route) |
| Styling | Tailwind v4 with design tokens as CSS variables; shadcn/ui restyled |
| Board | `chessground` (Lichess) |
| Rules, FEN, PGN | `chessops` (Lichess) |
| Engine | Stockfish WebAssembly, **multi-threaded**, in a Web Worker (needs cross-origin isolation headers) |
| Local data | IndexedDB via Dexie |
| Settings state | Zustand + `persist` |
| Remote data | TanStack Query for Lichess, Chess.com and Open Library calls |
| EPUB | `epub.js` (or JSZip + DOMParser if it fights the build) |
| Scheduling | `ts-fsrs` |
| PWA | `vite-plugin-pwa` |
| Tests | Vitest, Testing Library, Storybook, Playwright |
| License | **GPL-3.0** (required by chessground) |

## 8. Design direction

A calm, bookish study: warm cream paper, dark brown ink, a burnt-orange accent, a wooden board. Book text is set in a serif; notation is always monospace; UI is a clean sans. The dark theme keeps the same warmth. Full system in `DESIGN_SYSTEM.md`.

## 9. Quality bar

- **Reading feels instant:** clicking a move updates the board in under 50 ms; opening a chapter of a typical EPUB takes under 1 s.
- **The parser is trustworthy:** it never puts an illegal move on the board, and anything it can't read is shown, never silently dropped.
- **AI is optional and checked:** the app is fully usable with no API key, and every AI-suggested move passes the same legality check before the user sees it.
- **Offline:** books, notes and Study work with no network after first load. Features that need Lichess say so instead of failing.
- **Privacy:** books and notes never leave the device. The only outbound requests are to the hosts listed in `ARCHITECTURE.md §9`, and the AI host only when the user has added a key.
- **Accessibility:** keyboard navigable (including move stepping), visible focus, WCAG AA contrast in both themes, no colour-only meaning.
- **Responsive:** usable down to 360 px; optimised for desktop.

## 10. Decisions and open questions

**Decided**
- Name: **Passant**.
- Books are the main feature; game import is optional.
- EPUB and PDF both open in the reader; an EPUB's moves are clickable in the text, a PDF's are read from what the reader selects.
- Five tabs: Home, Study, Analysis, Books, Notes.
- Local-first with no backend in v1.
- Light cream theme is the default; dark theme ships in v1 too.
- Lichess libraries for the board and rules; multi-threaded Stockfish in the browser, with the app served cross-origin isolated.

**Open**
- AI provider for paste cleanup, and whether it's user-supplied key only or a small serverless proxy.
- Descriptive notation (P-K4) support: v2 AI-only, or a deterministic converter?
- Logo.
