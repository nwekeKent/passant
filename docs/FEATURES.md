# Passant — Features and Acceptance Criteria

Behaviour and "done" checks for every feature. Tags: **v1**, **v2**, **later**. IDs are referenced from `ROADMAP.md` and commit messages (`feat(books): B3 clickable moves`).

---

## Home

### H1 · Home screen — v1
**Behaviour**
- Shows, in order: Continue reading (most recently read example), Study due today, Recently saved notes, and the optional "Connect your games" card.
- Continue reading shows a MiniBoard of the exact position, book, chapter, example, the move (`6.Be3`), the page, and a progress bar. "Keep reading" opens the reader at that node.
- Study due shows the count, an estimated time (≈ 45 s per card), and a breakdown by source.
- **Empty state** (nothing read, saved or practised): four start cards — Open an EPUB or PDF, Try the sample chapter, Solve puzzles, Paste moves.

**Acceptance**
- [x] With no data, the empty state appears and each card leads to its flow.
- [x] After reading to a move and closing the tab, Home reopens at exactly that move.
- [x] The due count matches the Study queue.
- [x] "Connect your games" disappears once your own account is connected.

---

## Books

### B1 · Shelf — v1
**Behaviour**
- Grid of books (cover, title, format, progress), a Continue reading hero, and a drop zone.
- Generated cover when the book has none.
- Per-book menu: rename, set ISBN (fetches cover and metadata from Open Library when online), delete (with confirmation and an "export first" link).

**Acceptance**
- [ ] Dropping an `.epub` anywhere on the shelf starts an import.
- [ ] Deleting a book removes its chapters, examples, and cards, but keeps notes (they become "from a deleted book").
- [ ] Works offline; Open Library lookups are skipped with a quiet note.

### B2 · EPUB import — v1
**Behaviour**
- Stores the file locally, reads the table of contents, creates chapters as `pending`.
- Chapters are parsed when first opened (in a worker). The shelf shows per-chapter state: Ready (n moves), Reading, n moves need a look, On open.

**Acceptance**
- [ ] A 300-page EPUB imports (TOC visible) in under 3 s; the first chapter opens in under 1 s after that.
- [ ] DRM-protected EPUBs fail with a clear message, not a crash.
- [ ] Re-importing the same file asks whether to replace or keep both.

### B3 · Reader — v1
**Behaviour**
- Focus-mode layout: icon rail, book text in a serif `paper` column, board on the right.
- Every recognised move in the text is a MoveToken button. Clicking it puts the board at that position.
- MoveToken states as in `DESIGN_SYSTEM.md §6`: current, played, ahead, variation, unreadable, hint.
- Moves mentioned in prose ("f3, Qd2") are `hint` tokens: hovering or focusing shows them on the board while that example is open; they don't move the main line.
- A line that starts in the middle of a game asks for its position: set up the board, paste a FEN, or continue another example.
- Corrections can be undone under the text.
- Reader font size adjustable (14–20 px); progress saved continuously (example, node, page).

**Acceptance**
- [x] Clicking any move updates the board in under 50 ms.
- [x] Unreadable tokens are visible and clickable, never hidden; clicking one opens the fix popover (type the move, or pick a suggested fix).
- [x] Fixing a token re-validates the rest of that example and updates statuses.
- [x] Reopening the book returns to the same move, scrolled into view.

### B4 · Variations and move navigation — v1
**Behaviour**
- Clicking a move inside a variation enters it; the VariationPath shows "Main line › 6…e6 (variation)" and a "Back to main line" button returns to the move where the variation branched.
- Keyboard: ← / → previous/next move in the current line; ↓ enter the first variation at this move; ↑ leave the variation; Home / End start/end of the example. In the reader, B switches between the book and the board.
- Playing your own move on the board that isn't in the book adds a user variation (shown with a "yours" marker), never altering the book's tree.

**Acceptance**
- [x] Nested variations (two levels) can be entered and left with the keyboard alone.
- [x] "Back to main line" always lands on the branching move.
- [x] User variations are saved and can be deleted; book moves cannot be deleted from the reader.

### B5 · Guess the move — v1
**Behaviour**
- A toggle in the reader header (and keyboard `G`). When on, the next book move shows as `6…?` and the GuessPrompt asks "What does Black play?".
- The user plays a move on the board. Correct: ✓ "That's the book move", the token reveals, board continues. Wrong: the user's move shows briefly, then "The book plays 6…e5" with an option to see the engine's view of their move (if the engine is on).
- "Reveal" skips the guess. Guess-the-move applies to main-line moves only.
- The score since the book was opened is shown discreetly ("7 of 10"); no points or streaks. Reveal doesn't count.
- It applies to the example on the board, from the position you're at. In an EPUB the rest of that example is hidden; a PDF page can't be hidden in part, so it's covered. Notes and the engine wait until the move is found.
- It works the same in pasted books.

**Acceptance**
- [x] With guess on, the next move's text is not visible anywhere on screen (book text, move list, engine).
- [x] Wrong guesses never change the book's tree.
- [x] The toggle state is remembered per book.

### B6 · Paste moves — v1
**Behaviour**
Three steps on one screen (see `Paste.dc.html`):
1. **Paste** text into a box; choose a start: *Continue this example* (default when opened from the reader), *New example from move 1*, or *FEN / set up the board*.
2. **Check what was read:** a StatusRow per move pair. ✓ read (with notes like "joined 'ex f4'"), – skipped ("looks like a page number"), ✗ can't read, … waiting on an earlier problem. Variations listed indented.
3. **Preview and add:** board at the last readable move, destination (book › example), page (auto-filled if a page number was detected), "Add n moves and keep reading".

**Acceptance**
- [ ] Every fixture in `src/lib/parser/fixtures/` produces its expected statuses and PGN.
- [ ] Nothing illegal is ever added; unreadable tokens block only the moves after them.
- [ ] Adding to an existing example appends at the current node, or as a variation if the first pasted move differs from the existing next move.
- [ ] A user can fix an unreadable token by typing it, and the rest re-validates instantly.

### B7 · Starting positions — v1
**Behaviour**
- Options everywhere a start is chosen: from move 1, paste FEN (validated), set up the board (chessground editor mode with side to move and castling toggles), continue the current example.
- (v2) "Find this game": look up the position after the first few moves in the Lichess masters database and offer matching games.

**Acceptance**
- [ ] An invalid FEN shows the exact problem ("two white kings").
- [ ] The board editor can't produce an illegal position (e.g. side not to move in check).

### B12 · PDF import and reading by selection — v1
**Behaviour**
- A PDF opens as printed, with its text selectable, and the board beside it. Pages, zoom, and the PDF's own contents list.
- In PDFs and EPUBs, selecting text offers "Read selected moves": the paste steps (B6) with the text, page and starting point filled in. A selection that starts after move 1 continues the example on the board.
- Reading position (page, example, move) is remembered per book.
- A selected opening table offers its columns, one line of play at a time. A blank top, or "…" in White's place, means the move in the column to its left.

**Acceptance**
- [x] A game that runs over a page break can be read in two selections into one example.
- [x] Locked, damaged and non-book files give a clear message.
- [x] A page without text says so.
- [x] Opening tables in columns can be read line by line.

### B8 · AI cleanup — v2
**Behaviour**
- When the paste or reader has unreadable tokens and an AI key is set, a "Fix n with AI" button appears. It sends only the snippet and current FEN.
- Results show as AISuggestion cards: original struck through, suggested move, "legal here ✓", one-line reason, Accept / Type it myself.

**Acceptance**
- [ ] Without a key, the button reads "Add an AI key in Settings to fix these automatically" and everything else works.
- [ ] Illegal suggestions are filtered out before display.
- [ ] Nothing is applied without Accept. Accepted moves are marked `source: 'ai'`.
- [ ] Network failure shows a retry, never a spinner that never ends.

### B9 · Diagram check — v2
When a diagram in the book can be read (image alt text, chess font, or a FEN under it), compare it with the board at that point: "Matches the board" (`ok`) or "Doesn't match — the book's diagram has a pawn on e5" with an option to jump to the diagram's position.

### B10 · Author vs engine — v2
After an example is opened, a background low-depth scan of the main line flags moves where the evaluation swings by more than 1.0 pawn against the book's annotation. The flag is invisible until the user reaches that move. Copy always says "engine disagrees", never "the author is wrong".

### B11 · Find the game — v2
From a snippet's position, query the masters explorer for top games; if the user picks one, import the full game as the example's main line and keep the book's annotations attached.

---

## Notes

### N1 · Save a position — v1
**Behaviour**
- "Save position" (header button or `S`) on any board screen opens a side sheet: title, body (markdown), tags (autocomplete from existing), arrows/highlights from the board, and an optional "Make a practice card" toggle (on by default).
- The note stores the position key, FEN, and its source (book, example, node, page, or game and ply).

**Acceptance**
- [x] A note saved in a book appears when the same position is reached in Analysis or another book, with its source shown.
- [x] Arrows drawn before saving are restored when the note is opened.
- [x] Notes can be edited and deleted; deleting also deletes its card after confirmation.

### N2 · Notes screen — v1
**Behaviour**
- Sidebar: tags with counts; source filter (books, games, Analysis).
- Grid of note cards (MiniBoard, title, excerpt, tags). Clicking opens the note at its source.
- "Drill these n" creates a Study session filtered to the current view (v2: S3).

**Acceptance**
- [x] Filters combine (tag + book).
- [x] Tag rename and merge update every note.

### N3 · Search — v2
Search box over note titles, bodies, tags, book titles; a FEN or position key typed in finds notes for that position.

---

## Study

### S1 · Study session — v1
**Behaviour**
- Shows due cards one at a time. Board at the card's position, orientation from the side to move.
- `find-move`: the user plays a move. Correct: ✓ and the explanation (note body, book source). Wrong: the move is marked `sq-mistake`, the correct move is shown, then the explanation.
- `recall-note`: the position and the note's title; "Show note" reveals the body.
- After the answer: GradeButtons (Again / Hard / Good / Easy, keys 1–4) with next intervals.
- "Stop practising this", under the grades, takes the card out of Study for good, whatever it came from, with a few seconds to undo it. The note, game or puzzle history stays; a puzzle missed again makes a new card.
- Progress at the top ("6 / 14"); "End session" any time.

**Acceptance**
- [x] The answer and explanation are not visible before the user answers or reveals.
- [x] Grading updates the card with ts-fsrs and the next due date matches the button's interval.
- [x] A card can be removed from the session, and undoing it brings back its history and due date.
- [x] Sessions work offline.
- [x] A card can be opened at its source from the explanation panel.

### S2 · Card creation — v1
- Saving a note with the "practice card" toggle creates one card. If the note's position has a following book move (or the user marks one), it's a `find-move` card; otherwise `recall-note`.
- Cards are deduplicated by position key + answer.

### P1 · Puzzle pool — v1
**Behaviour**
- About 20,000 puzzles from Lichess's public database ship with the app, grouped by level and by topic. No account, no connection, no request to Lichess.
- Levels by Lichess puzzle rating: Beginner (under 1200), Easy (1200–1499), Medium (1500–1799), Hard (1800–2099), Expert (2100 and up).
- Topics in groups: tactics, checkmates, endgames, game phase, attack and defence. Level and topic combine; each choice shows how many you've solved.

**Acceptance**
- [x] Every puzzle in the pool is legal from first move to last.
- [x] Only one level's puzzles are loaded at a time.
- [x] Puzzles you haven't seen come first.

### P2 · Solving puzzles — v1
**Behaviour**
- The opponent's move is played, then you find the reply, until the line ends. Replies are played for you.
- A wrong move is marked, then taken back; you can try again, but the puzzle counts as missed. "Show the answer" also counts as missed.
- Any move that gives checkmate is accepted.
- Afterwards: topics, rating, the moves, "Save position", and "Next puzzle".

**Acceptance**
- [x] With no topic chosen, topics are hidden until the puzzle is over. Saved notes on the position are hidden until then too.
- [x] Solvable with the keyboard alone.

### P3 · Missed puzzles come back — v1
A missed puzzle joins the Study queue the next day and is then scheduled like any other card. Missing it again doesn't add a second card.

### S3 · Drills by tag or book — v2
`/study?tag=…` or `?book=…` runs a session over those cards regardless of due date, without changing their schedule unless the user opts in.

### S4 · Your own mistakes — v1
After a retry (G3), tick the mistakes to keep. Each becomes a `blunder` card: the position before the move, find a better one. Moves about as good as the best count too. The card names the game it came from, and stays if the game is removed. Later: "seen 3×" when a position recurs across games.

### S5 · Learning openings — v2
**Behaviour**
- "Openings" on the Study page: the lines you're learning, and the way to choose more. `/study/openings`: 12 popular openings with a short guide each, then a search over every named one (Lichess's CC0 list).
- `/study/openings/$opening`: each side's plan and what to watch for (popular ones), your side, and the lines to tick. Named lines without a move for your side aren't shown.
- "Practise this line" in the explorer, on a game, and on a book example from the normal starting position: the moves up to the one on the board. Not there while guess the move is asking.
- `/study/lines/$lineId`: go through the line, with a word on the moves that matter, then play it from memory. The other side answers by itself, and a wrong move can be tried again. The line's name shows only at the end.
- Each position where it's your move becomes one `opening` card, due from tomorrow. Lines that share a position share its card. If they go on differently, each of their moves counts. So do the different moves of one line that comes back to a position. Openings due the same day are asked in the order of their moves.
- "Stop learning this line" takes the cards no other line uses. The rest keep their history.
- The guides are original text, written for the app.

**Acceptance**
- [x] Every line, named or in a guide, is legal.
- [x] A card shows the moves so far. The line's name, which may give the move away, and what's said about it appear only after the answer.
- [x] Adding a line twice changes nothing. A card that was stopped doesn't come back when another line is added, removed or imported.
- [x] Works offline, and lines come through an export and import without duplicates.

Later: showing where your own games left a line you're learning.

---

## Analysis

### A1 · Paste a PGN — v1
**Behaviour**
- `/analysis/new`: a box that accepts a full PGN (headers, comments, variations, NAGs), multiple games, or bare moves.
- Multiple games: a list to pick from, with "Import all".
- Saved as `games` with `source: 'pgn'`.

**Acceptance**
- [ ] PGN with comments, NAGs and nested variations round-trips (import → export) without loss.
- [ ] Malformed PGN shows the line and the problem.

### A2 · Game on the board — v1
**Behaviour**
- The board fills the height of the window; the panel beside it is as tall and scrolls on its own, so the page doesn't.
- Eval bar (hidden until the engine is on), move list with variations, notes for the current position, and the explorer strip (v2).
- The user can add variations; the original game's moves are kept as the main line.
- "Open in Lichess" opens the game in Lichess's analysis board (via the import URL or the game's Lichess id).

**Acceptance**
- [ ] Keyboard navigation as in B4.
- [ ] Notes for the current position (from any source) appear in the side panel.

### A3 · Opening explorer — v2
**Behaviour**
- `/analysis/explorer`, and "Show explorer" on any game. Off until it's opened; not available while retrying mistakes.
- The opening's name, then the moves played from the position, most often first: how many games, the results, and on Masters the average rating. Pressing a move plays it.
- **Masters:** Lichess's database of master games. Results as White won, drew, Black won, in white, grey and dark with the percentages written in. A few top games open on Lichess.
- **Your games:** the games imported for you (G1), from every account of yours together and from your side, as White or Black. Worked out on this device.
- Only the position is sent, 300 ms after stopping on it, and the answer is kept for 30 days.
- There's no tab for ordinary players' games: Lichess only answers that with a login.

**Acceptance**
- [x] Nothing is asked of Lichess until the explorer is open on Masters.
- [x] A move that isn't legal is left out and counted, never offered.
- [x] Without a connection, Your games, opening names and positions seen before still work, and Masters says it needs one.
- [x] If Lichess asks for a login or for a pause, it says so.

---

## Your games (optional)

### G1 · Lichess import — v2
**Behaviour**
- `/analysis/import`: a Lichess username (or a link to a profile), yours or an opponent's. Games there are public, so there's no login.
- Choose the latest 200, the latest 1,000 or all, and which speeds. Games are saved as they arrive, with progress and a Stop button, and the import goes on while other screens are open.
- "Get new games" fetches what was played since. "Get 200 older" goes further back.
- Every move is checked. Variants, games without moves and games that can't be read are left out, counted and reported.
- The game list is newest first, 50 at a time, by player or pasted. Games open from your side of the board, or the player's.
- Settings → Players removes a player, with or without their games. Notes always stay.

**Acceptance**
- [x] Stopping, or losing the connection, keeps what arrived, and the next import leaves no gap.
- [x] Importing the same games again adds none twice. A game between two saved players is stored once and shown under both.
- [x] Nothing is sent until a button is pressed, and then only the username and the choices.
- [x] Without a connection, importing says it needs one. Games already here still work.
- [x] Players and their games come through an export and import.
- [x] With 5,000 games, the list opens in under half a second.

### G4 · Prepare for an opponent — v2
**Behaviour**
- `/analysis/prepare/$player`: choose your colour, and the board starts at move 1 beside every move from their games with the other colour: how often it was played and how they did with it. Limit it to a speed, or the last 3, 6 or 12 months.
- Pressing a move, or playing one on the board, goes down the line. Games that got there by another move order count too.
- Below: the latest of their games with this position (opened at that move), and your notes on it, from books too. "Save position" and the engine work as elsewhere.
- It shows what they do. It doesn't suggest a plan.

**Acceptance**
- [x] Results are always from the opponent's side, and counts come with the percentages.
- [x] The line is in the URL: a reload keeps it and Back undoes a move.
- [x] Works offline once the games are imported.
- [x] With 5,000 games, it opens in under half a second.

### G2 · Chess.com import — v2
Username only. Fetches the archive list, then each month in sequence (never in parallel). Incremental: only months after the latest imported month, plus re-fetch of the current month.

### G3 · Game review — v1
**Behaviour**
- "Review game" on any game. A game from Lichess that has been analysed there uses that analysis, asked for when it isn't saved yet, so nothing runs here. Otherwise the engine goes through the moves on one core, with progress and Stop. It carries on while other screens are used and waits while the on-screen engine is thinking.
- Shows accuracy for each side, a graph, the opening's name, and how many moves of each kind. Every move gets a label by the share of winning chances it gave away:

| Label | Chances lost | Mark |
|---|---|---|
| Book | a known opening position | |
| Best | the engine's first choice | |
| Excellent | under 2% | |
| Good | 2–5% | |
| Inaccuracy | 5–10% | ?! |
| Mistake | 10–15% | ? |
| Blunder | 15% or more | ?? |

- The current move's label is a sign on the board, by the piece that moved, as well as a word in the panel.
- Those are Lichess's own limits. Lichess doesn't say which good moves were best, so its reviews call them "Best or excellent".
- "Retry mistakes" goes back to before each mistake and blunder. The other side's last move is marked on the board, and a red arrow shows the move that went wrong. The answer isn't shown until it's found or asked for; any move about as good counts. Afterwards you choose which to keep (S4).

**Acceptance**
- [x] A review can be stopped, survives a reload, and goes on from there.
- [x] Works offline with local Stockfish.
- [x] The better move is nowhere on the page during a retry.
- [x] Reviewing a game analysed on Lichess doesn't start the engine.

Later: reviewing many games at once, and mistakes that keep coming back.

---

## Engine

### E1 · Engine on demand — v1
**Behaviour**
- "Show engine" on any board screen. Off by default everywhere. While guess-the-move is on, the engine stays off until the guess is made.
- Shows eval, depth, and top 3 lines in mono (1 to 5); lines are clickable to preview.
- Draws the best moves on the board as numbered arrows: 3 by default, 0 to 5 in the engine panel or Settings.
- Stops at depth 22 or after 8 seconds, whichever comes first, on 2 threads. All of it can be changed in Settings.
- Uses cloud eval when available, otherwise local Stockfish.

**Acceptance**
- [x] In the production build, `crossOriginIsolated` is true and the engine reports more than one thread; with the headers removed, it still works on one thread.
- [ ] Turning the engine off stops computation (CPU drops).
- [ ] Moving to a new position cancels the old analysis within 100 ms.
- [x] Works offline with local Stockfish.

### E2 · Play it out — v2
"Play from here" against Stockfish at a chosen strength. The game is saved as a user variation on that node.

### E3 · Tablebase — v2
With ≤7 pieces and online, show the tablebase verdict ("Draw", "White wins in 23") and best moves, labelled as tablebase, not engine.

---

## App-wide

### X1 · Sample chapter — v1
A built-in book with one chapter, "Three short attacks": Légal's mate, Morphy at the opera (1858) and the Immortal Game (1851), annotated in original text written for Passant. Opens in one click from the empty Home. Can be removed from the shelf and restored from Settings.

### X2 · Themes — v1
Light (cream), Dark, System. Accent choice (§2.5 of the design system). Applies instantly, persisted.

### X3 · Settings — v1
Sections: Appearance (theme, accent, reader font size, board coordinates on/off, piece animation), Engine (depth, lines, threads, whether multi-threading is active, and whether to ask Lichess for a deeper evaluation), Study (daily limit, retention), Accounts (Lichess, Chess.com — v2), AI (provider, key — v2), Data (export, import, delete everything), About (version, licences, GPL source link).

### X4 · Export and import — v1
- Export: one `.zip` with all data as JSON plus PGN files of every example and game; option to include the EPUB and PDF files. Settings stay with the device.
- Earlier exports (plain `.json`) can still be imported.
- Import: validates the file, shows what will be added, merges.
- Delete everything: double confirmation, suggests export first.

**Acceptance**
- [x] Export → delete everything → import restores books, examples, notes, cards and review history exactly.

### X5 · Offline and install — v1
- Installable; after first load, Home, Books (reader and paste), Notes, Study and Analysis (PGN + local engine) work with no network.
- Network-only features (explorer, imports, AI, Open Library; all v2) show a clear "needs a connection" state. In v1 the only one is the Lichess evaluation, and the local engine covers for it.
- When a new version is ready, a notice offers to reload. It never reloads by itself.

**Acceptance**
- [x] After one visit, with the network off: the sample opens, a position is saved, puzzles load, a PGN opens and the multi-threaded engine runs.

### X6 · Phone layout — v1
- Bottom tab bar with all five tabs.
- Study fully usable on a phone. Reader: board pinned on top, text scrolls beneath. Reading selected moves or setting a position up takes the whole screen. Paste and Analysis usable but optimised for desktop.
- Controls are at least 44 px high on touch screens, apart from moves inside text.

**Acceptance**
- [x] No page scrolls sideways on a phone.
- [x] The board stays in view while the book scrolls.

### L1 · Export a chapter to a Lichess study — v2
With Lichess connected, export a book chapter (its examples as study chapters, with your notes as comments and your arrows as shapes) to a new or existing Lichess study, so it can be reviewed in the Lichess app. Book prose is not exported, only moves, your notes and the page references.

---

## Later

- Diagram photo → position.
- Outdated-theory flags (book move vs current master statistics).
- Puzzles matched to the chapter just read.
- Learn concepts in Study, such as pawn structures and typical plans, the way openings are learned now (S5).
- Repertoire builder and drills.
- Plain-language explanations of mistakes, written from engine lines.
- Stats: accuracy by phase, results by opening.
- Master-game search by player and event (TWIC, indexed locally).
- Sync between devices.
