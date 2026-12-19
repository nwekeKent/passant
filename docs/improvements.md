# Passant — Improvements

Things to make better later: ideas, gaps found while building, and tidying. New features with an ID live in `FEATURES.md` (the v2 list in `ROADMAP.md`, and the "Later" list at the end of `FEATURES.md`). This file is for everything else.

Add an item when you notice it, with where it came from. When one is picked up, move it into `FEATURES.md` or `ROADMAP.md` if it needs a spec, and delete it here once it's done.

## Books: revisit the whole section

There's a large gap between the idea (open a book and every move is clickable) and something usable. Start by reading real books, mostly PDFs, end to end, and listing where it breaks down. Then decide what to rebuild. What's known now:

- PDFs only work by selecting text, which goes through the paste flow. Only EPUBs have moves you can simply press.
- The v2 book features aren't built yet: AI cleanup (B8), diagram check (B9), author vs engine (B10) and find the game (B11).

**The biggest pain: setting up positions.** Having to set up the board every few pages is stressful. Most books don't even write the moves that lead to a position: they show a picture of it. So the main way into an example is a diagram, and today the only ways in are moves, a FEN, or setting up the board by hand (B7).

- **Read the diagram and set up the board from it.** `PRODUCT_SPEC.md` lists "no diagram photo recognition" as a non-goal, and B9 only checks diagrams that can already be read. This would reverse that, so it needs a spec.
- **Start with what's cheapest.** Check your own books first: some PDFs draw diagrams with a chess font, which can be read as text with no recognition at all. Others are pictures, which need recognition: a small model running on the device, or an LLM that can read images (see the next section on what may leave the device).
- **Never guess.** A picture doesn't say whose move it is or who can still castle. Show the position read from the picture next to the book's, and have the reader confirm or fix it before it's used (rule 1). Fixing should mean one or two taps, not setting up again.
- **Remember it.** A diagram read once stays with the book, keyed by its position, so it's never set up twice.

## An LLM for real improvement

The app needs some intelligence to help a player actually improve, not only to store and replay positions. Possible uses:

- Explain a mistake in plain words, from the engine's lines (in `FEATURES.md` "Later").
- Explain a position or a plan while reading or going through a line, and fill gaps in the opening notes.
- Read moves the parser can't, as planned for B8.
- Spot what keeps going wrong across your games and cards, and suggest what to study next.

Rules it must keep:

- It's optional: everything works without it (rule 3).
- Every move it suggests is checked for legality first (rule 1).
- It doesn't give the answer away (rule 4).
- **Decide first: what may leave the device.** Today's rule is that books and notes never do, and that B8 sends only a snippet and a position. Explanations and coaching may need more: your games, notes, or passages from a book. That needs a decision and new wording in rule 2.
- **Also open: whose key.** The user's own key from the browser (planned for B8), a small server of our own, or a model that runs on the device. `PRODUCT_SPEC.md` lists this as an open question.

## Study and openings

- **Opening notes from a source you trust.** The 12 guides in `src/lib/openings/guides.ts` are a stand-in, written for the app and not checked by a strong player. Options:
  - Wikibooks' chess openings book. It's free with credit and a link (CC BY-SA 4.0), and it'd be a new host for `ARCHITECTURE.md §9`. It has pages for 286 of the 606 positions in the guides' lines. It's good on the Ruy Lopez, Caro-Kann, Slav and Dragon, but thin on the London, English and Nimzo-Indian.
  - Your own notes, which already show beside a line when saved on its position.
  - An opening book you import, read only on this device. Its text can't go in the repo.

  Suggested order: your own note first, then your book's, then Wikibooks, with the guides only filling gaps.
- **Your own notes on opening cards.** Notes saved on a position show while going through a line, but not on the card after you answer.
- **Comments from a pasted PGN.** "Practise this line" doesn't carry the PGN's comments over, so they don't show while going through the line.
- **Where your games left a line.** Show where your own games left a line you're learning (from S5).
- **Concepts in Study.** Pawn structures and typical plans, learned the way openings are (in `FEATURES.md` "Later").

## Explorer

- **Check the top-game links.** They now go to Lichess's master games (`/import/master/{id}/white`). Lichess's bot check stopped this being tested from here, so open one by hand.
- **Masters may need a login one day.** Lichess's API docs list a login for the masters database. If it starts answering 401, the explorer says so; a sign-in with Lichess (redirect, not popup) would bring it back.

## Offline and loading

- **First visit is slow to work offline.** The live site took about 90 seconds to save everything it needs (about 12 MB: both Stockfish builds, PDF.js, the puzzles). Save the core first and the rest later, or say on screen when offline use is ready.

## Design and code

- **An 18px heading size outside the type scale.** `text-[18px]` is used in 14 places and isn't in `DESIGN_SYSTEM.md §3`. Add it to the scale or move them to an existing size, all at once.
- **Stories for `Explorer` and `OpeningsSection`.** Both load their own data, so they'd need fake data in Storybook. Their parts already have stories.
- **One place to delete a card.** `refreshOpeningCard` in `lib/db/lines.ts` repeats `deleteCard` from `lib/db/cards.ts`. Sharing it needs a small module of its own, since `cards.ts` already imports `lines.ts`.
- **The opening page's props.** `known`, `keyOf`, `chosen`, `onToggle` and `side` travel together in `opening-page.tsx`; they could be one object.
