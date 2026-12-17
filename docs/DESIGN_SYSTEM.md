# Passant — Design System

Visual reference: the wireframe canvas "Passant — Chess Study App Wireframes" (see §9 for which mockup is which screen). When this doc and a mockup disagree, **this doc wins**. In particular, the mockups use an older accent (`#A65A24`); the tokens below were darkened slightly so every text colour passes WCAG AA.

## 1. Principles

1. **A book, not a dashboard.** Warm paper grounds, dark brown ink, generous margins. The board looks like a printed diagram: a wooden board, not a screen-blue one.
2. **Three typefaces, three jobs.** Serif for reading (book text, display titles). Sans for interface. Monospace for every move, FEN, eval and number, so notation always reads as notation.
3. **One action colour.** Burnt orange marks the primary action, the current move, the active tab and focus. Nothing decorative is orange.
4. **The board is the hero.** On any screen with a board, nothing competes with it: panels are quiet, borders are hairlines, the engine is hidden until asked for.
5. **Thinking first.** Anything that would give the answer away (the next move, the engine's opinion, an author-vs-engine flag) stays hidden until the user acts.
6. **Never colour alone.** Every state that uses colour also has a glyph, a word, an underline style or a position.

## 2. Colour tokens

Light (cream) is the default. Dark keeps the same warmth. Contrast figures are against `bg`; every text token also passes 4.5:1 on `card` and `surface`.

### 2.1 Grounds and lines

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#F6F1E7` | `#171411` | App canvas |
| `surface` | `#EFE8DA` | `#1D1915` | Left nav, phone tab bar |
| `card` | `#FFFCF6` | `#211D18` | Cards, panels, inputs |
| `paper` | `#FFFCF5` | `#1C1915` | Reader text column |
| `raised` | `#F3EDE1` | `#2A251F` | Secondary buttons, segmented controls |
| `selection` | `#F1E4D3` | `#3A2A1C` | Active nav item, selected row, accent-soft chips |
| `line-soft` | `#EFE7D8` | `#2A251F` | Row separators inside cards |
| `line` | `#E3DACA` | `#332D26` | Card borders, region dividers |
| `line-strong` | `#D9CEBA` | `#443C33` | Inputs, buttons, emphasised borders |
| `dash` | `#CFC3AD` | `#544A3F` | Dashed drop zones, optional-feature cards |

### 2.2 Text

| Token | Light | Dark | Contrast on bg (L / D) | Use |
|---|---|---|---|---|
| `text` | `#2A2620` | `#EDE6DA` | 13.4 / 14.8 | Primary text |
| `text-dim` | `#5C5447` | `#C9BFB0` | 6.6 / 10.1 | Secondary text, idle nav, played moves |
| `muted` | `#6B6154` | `#A39787` | 5.4 / 6.4 | Meta, labels, captions |
| `faint` | `#8A7F70` | `#8C8172` | 3.5 / 4.8 | **Non-text only:** board coordinates, disabled icons, decorative rules |

### 2.3 Action and status

| Token | Light | Dark | Contrast on bg (L / D) | Use |
|---|---|---|---|---|
| `accent` | `#994F1E` | `#E09A5F` | 5.3 / 7.8 | Primary button, current move, active tab, links, focus |
| `accent-hover` | `#7E3F15` | `#EDB383` | 7.2 / — | Link and button hover |
| `on-accent` | `#FFFDF8` | `#1A140E` | 5.9 / 7.8 on accent | Text on accent fills |
| `ok` | `#38704A` | `#86BE8F` | 5.2 / 8.5 | Legal ✓, finished, "matches the board" |
| `error` | `#A8413A` | `#E8877B` | 5.4 / 7.1 | Unreadable move, blunder, "Again" |
| `inaccuracy` | `#75661A` | `#F0DC82` | AA in both | A reviewed move in text: inaccuracy |
| `mistake` | `#8A5200` | `#F7B91C` | AA in both | The same: mistake |
| `blunder` | `#B8261B` | `#FF7566` | AA in both | The same: blunder |
| `info` | `#3A6687` | `#8DB4D3` | 5.4 / 8.4 | Variations, AI suggestions, engine-disagrees flags |

Soft fills are the status colour at low opacity over the ground: `accent-soft` = `selection`; `ok-soft`, `error-soft`, `info-soft` = 10% of the colour, with a border of the same colour at 30%.

### 2.4 Board

| Token | Light | Dark | Use |
|---|---|---|---|
| `board-light` | `#F0E3C8` | `#D8C6A5` | Light squares |
| `board-dark` | `#B88A62` | `#9A7350` | Dark squares |
| `piece-outline` | `#3B352D` | `#2A2620` | Stroke around white pieces |
| `sq-last-move` | accent @ 34% | accent @ 40% | Last move from/to squares |
| `sq-mistake` | error @ 34% | error @ 40% | The move you got wrong in Study |
| `sq-hint` | info @ 42% | info @ 45% | Suggested move preview (paste, AI) |
| `engine-arrow` | `#28567C` | `#28567C` | The engine's arrows, numbered in `on-engine-arrow` |
| `mark-inaccuracy` | `#F7E08C` | same | Sign for ?!, with `on-mark` (`#2A2620`) |
| `mark-mistake` | `#F5B301` | same | Sign for ?, with `on-mark` |
| `mark-blunder` | `#DC2F22` | same | Sign for ??, with white; the red arrow in a retry |
| `eval-white` | `#FFFFFF` | `#EDE6DA` | White's share of the eval bar |
| `eval-black` | `#3B352D` | `#0B0A08` | Black's share (dark mode adds a `line-strong` border) |

The board is slightly dimmed in dark mode so it doesn't glare, but it stays wood-coloured in both themes.

### 2.5 Accent setting

Settings lets the user swap `accent` for burnt orange (default), ink blue (`#3A6687` / `#8DB4D3`), green (`#38704A` / `#86BE8F`) or brick (`#A8413A` / `#E8877B`). All four pass AA in both themes and with `on-accent` text. Implement with `data-accent` on `<html>`. Status colours stay fixed, so when the accent is ink blue, variations switch to brown (`text-dim` + dotted underline) to stay distinguishable.

### 2.6 Tailwind v4 / shadcn mapping (`src/index.css`)

Keep shadcn's variable names so generated components inherit the theme.

```css
@import 'tailwindcss';
@import 'tw-animate-css';
@import 'shadcn/tailwind.css';
@import '@fontsource-variable/inter';
@import '@fontsource-variable/source-serif-4';
@import '@fontsource-variable/source-serif-4/wght-italic.css';
@import '@fontsource/ibm-plex-mono/400.css';
@import '@fontsource/ibm-plex-mono/500.css';
@import '@fontsource/ibm-plex-mono/600.css';

@custom-variant dark (&:is(.dark *));

@theme inline {
  --font-sans: 'Inter Variable', system-ui, sans-serif;
  --font-serif: 'Source Serif 4 Variable', Georgia, serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, monospace;

  /* shadcn contract */
  --color-background: var(--bg);
  --color-foreground: var(--text);
  --color-card: var(--card);
  --color-card-foreground: var(--text);
  --color-popover: var(--card);
  --color-popover-foreground: var(--text);
  --color-primary: var(--accent);
  --color-primary-foreground: var(--on-accent);
  --color-secondary: var(--raised);
  --color-secondary-foreground: var(--text);
  --color-muted: var(--raised);
  --color-muted-foreground: var(--muted);
  --color-accent: var(--selection);
  --color-accent-foreground: var(--text);
  --color-destructive: var(--error);
  --color-border: var(--line);
  --color-input: var(--line-strong);
  --color-ring: var(--accent);

  /* passant extras */
  --color-surface: var(--surface);
  --color-paper: var(--paper);
  --color-raised: var(--raised);
  --color-selection: var(--selection);
  --color-line-soft: var(--line-soft);
  --color-line: var(--line);
  --color-line-strong: var(--line-strong);
  --color-dash: var(--dash);
  --color-dim: var(--text-dim);
  --color-faint: var(--faint);
  --color-accent-hover: var(--accent-hover);
  --color-ok: var(--ok);
  --color-error: var(--error);
  --color-info: var(--info);
  --color-board-light: var(--board-light);
  --color-board-dark: var(--board-dark);

  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 11px;
  --radius-xl: 14px;
}

:root {
  --bg: #f6f1e7;          --surface: #efe8da;     --card: #fffcf6;
  --paper: #fffcf5;       --raised: #f3ede1;      --selection: #f1e4d3;
  --line-soft: #efe7d8;   --line: #e3daca;        --line-strong: #d9ceba;
  --dash: #cfc3ad;
  --text: #2a2620;        --text-dim: #5c5447;    --muted: #6b6154;
  --faint: #8a7f70;
  --accent: #994f1e;      --accent-hover: #7e3f15; --on-accent: #fffdf8;
  --ok: #38704a;          --error: #a8413a;       --info: #3a6687;
  --board-light: #f0e3c8; --board-dark: #b88a62;  --piece-outline: #3b352d;
  --eval-white: #ffffff;  --eval-black: #3b352d;
  --shadow-board: 0 10px 28px rgb(70 52 30 / 0.16);
  --shadow-pop: 0 14px 34px rgb(70 52 30 / 0.14);
  color-scheme: light;
}

.dark {
  --bg: #171411;          --surface: #1d1915;     --card: #211d18;
  --paper: #1c1915;       --raised: #2a251f;      --selection: #3a2a1c;
  --line-soft: #2a251f;   --line: #332d26;        --line-strong: #443c33;
  --dash: #544a3f;
  --text: #ede6da;        --text-dim: #c9bfb0;    --muted: #a39787;
  --faint: #8c8172;
  --accent: #e09a5f;      --accent-hover: #edb383; --on-accent: #1a140e;
  --ok: #86be8f;          --error: #e8877b;       --info: #8db4d3;
  --board-light: #d8c6a5; --board-dark: #9a7350;  --piece-outline: #2a2620;
  --eval-white: #ede6da;  --eval-black: #0b0a08;
  --shadow-board: 0 10px 28px rgb(0 0 0 / 0.45);
  --shadow-pop: 0 14px 34px rgb(0 0 0 / 0.5);
  color-scheme: dark;
}

:root[data-accent='ink']   { --accent: #3a6687; --accent-hover: #2c4f69; }
:root[data-accent='green'] { --accent: #38704a; --accent-hover: #2a5638; }
:root[data-accent='brick'] { --accent: #a8413a; --accent-hover: #86332d; }
.dark[data-accent='ink']   { --accent: #8db4d3; --accent-hover: #b0cbe1; }
.dark[data-accent='green'] { --accent: #86be8f; --accent-hover: #a9d2b0; }
.dark[data-accent='brick'] { --accent: #e8877b; --accent-hover: #f0a99f; }

@layer base {
  * { @apply border-border outline-ring/60; }
  html { @apply font-sans; font-size: 13.5px; }
  body { @apply bg-background text-foreground antialiased; }
  ::selection { background: var(--selection); color: var(--text); }
}
```

> **As built:** `src/index.css` follows this block with three changes. (1) The root font size stays at the browser default and `body` gets `text-body` (13.5px), so Tailwind's spacing scale keeps its 4px base (§4); with `html { font-size: 13.5px }` every `p-4` would shrink to 13.5px. (2) The type scale in §3 is defined as `--text-*` tokens (`text-display`, `text-book-title`, `text-book`, `text-title`, `text-body`, `text-meta`, `text-overline`, `text-notation`, `text-data`), plus an `eyebrow` utility for the overline style (Tailwind’s own `overline` draws a line). (3) Extra tokens: `--breakpoint-desk: 900px` (the `desk:` variant, §5.3), `--radius-board`, `shadow-board` / `shadow-pop` utilities, and `swatch-*` colours for the accent picker.

> **Muted text is `text-muted-foreground`.** shadcn's `muted` is a fill role, so `text-muted` / `bg-muted` resolve to `raised`. Writing `text-muted` for meta text gives cream on cream (axe catches it at 1.1:1).
>
> `--color-accent` (shadcn's hover/selected role) maps to `selection`. The brand orange is `--color-primary`. In components use `bg-primary` / `text-primary` for orange and `bg-accent` for selected fills. Never write hex values in components.

Chessground board colours are set by overriding its CSS (`cg-board` background as an inline SVG of two tokens, or a generated data URI built from `--board-light` / `--board-dark`). Keep that in `src/components/chess/board/board-theme.css`.

## 3. Typography

All fonts self-hosted through `@fontsource`.

| Role | Font | Size / weight / line height | Use |
|---|---|---|---|
| Display | Serif | 28 / 600 / 1.2 | Screen titles (Home, Notes), big counts |
| Book title | Serif | 21–23 / 600 / 1.3 | Example headings in the reader, book names on cards |
| Book body | Serif | 16.5 / 400 / 1.75 | Reader text (user-adjustable 14–20) |
| Title | Sans | 17 / 600 / 1.3 | Panel and page titles in the UI |
| Body | Sans | 13.5 / 400 / 1.55 | Everything else |
| Meta | Sans | 12 / 400 / 1.45 | Captions, hints, breadcrumbs |
| Overline | Sans | 11 / 600, uppercase, +0.06em | "Continue reading", "Review today" |
| Notation | Mono | 12.5–14 / 600 | Moves, in the reader and everywhere else |
| Data | Mono | 11.5–12.5 / 500 | Evals, counts, FEN, ratings, page numbers |

Rules: moves are always mono, even inside serif book text. Use tabular figures for numbers in tables. No letter-spacing except the overline and `-0.01em` on display sizes.

## 4. Spacing, radius, elevation

- **Spacing:** 4px base. Use 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 40.
- **Radius:** `sm` 6 (chips, small buttons), `md` 8 (buttons, inputs), `lg` 11 (cards, panels), `xl` 14 (hero cards), board 4.
- **Elevation:** cards are flat with a 1px `line` border. Only the board (`--shadow-board`) and popovers/dialogs (`--shadow-pop`) have shadows.
- **Touch targets:** 44 px minimum on anything clickable in nav, tabs and the phone layout; 32–36 px allowed for secondary desktop buttons inside dense panels.

## 5. Layout

### 5.1 App shell (desktop ≥ 900px)

```
┌───────────────┬──────────────────────────────────────────────────┐
│ ◧ Passant      │  Header: breadcrumb · title       [secondary][primary]
│               ├──────────────────────────────────────────────────┤
│ ⌂ Home         │                                                  │
│ ↻ Study    6   │   Workspace                                      │
│ ▦ Analysis     │   (24–28px padding, 18–22px gaps)                │
│ ▤ Books        │                                                  │
│ ◇ Notes        │                                                  │
│               │                                                  │
│ (account /    │                                                  │
│  sync cards)  │                                                  │
└───────────────┴──────────────────────────────────────────────────┘
```

- **Left nav:** 212 px, `surface` fill, 1px `line` right border, 22px/14px padding. Items are 44 px high with a 7px radius; the active item uses `bg-selection text-primary`. Study shows a due-count badge.
- **Focus mode (reader, paste):** the nav collapses to a 64 px icon rail so the book and board get the width. Icons keep `aria-label`s.
- **Header:** 14–18px vertical padding, 1px `line` bottom border, breadcrumb in `muted` meta above the title.

### 5.2 Board screens

- From 1024 px, `BoardLayout`: the board is as big as the window's height allows, and the panel beside it (340–560 px) is as tall and scrolls by itself. The page doesn't scroll. Same size in Analysis, Prepare and Study, so it doesn't jump. ~420 px in the reader.
- Below the board: navigation controls, then context (guess prompt, variation path).

### 5.3 Below 900px

- Nav becomes a top bar with a menu button; under 640 px it becomes a **bottom tab bar** with the same five tabs and the Study badge.
- Board screens stack: board, controls, then panels.
- The reader on a phone shows the board pinned at the top and the book text scrolling beneath it. The moves, notes and engine are further down the board's own panel; a guess prompt sits right under the board.
- On touch screens, buttons and fields grow to 44 px and fields use 16 px text, or iOS zooms in on them.
- Wide tables scroll inside a bordered box.

## 6. Components

Primitives go in `src/components/ui/` (restyled shadcn), the shell in `src/components/layouts/`, shared chess UI in `src/components/chess/`, feature-only UI in `src/features/<feature>/components/`. Files are kebab-case (`move-token.tsx` → `MoveToken`). Each gets a Storybook story in both themes.

### Button
| Variant | Style |
|---|---|
| `primary` | `bg-primary text-primary-foreground`, 600 weight, `rounded-md`, 36–44 px high. One per region. |
| `secondary` | `bg-raised text-foreground border border-line-strong` |
| `ghost` | No fill, `text-dim`, hover `bg-raised` |
| `link` | `text-primary`, 600 weight, no underline until hover |
| `icon` | 34–44 px square, needs `aria-label` |
| `danger` | `bg-raised text-error border border-error/30` |

Labels are sentence case and verb-first: "Keep reading", "Paste moves", "Save position".

### NavItem
Icon (18 px Phosphor, `regular`; `fill` when active) + label + optional badge. States: idle (`text-dim`), hover (`bg-raised`), active (`bg-selection text-primary font-semibold`, `aria-current="page"`).

### Card / Panel
`bg-card border border-line rounded-lg`. Optional header row (title left, meta or link right) separated by a `line-soft` border. Variant `dashed` (`border-dashed border-dash`, no fill) for optional features such as "Connect your games".

### MoveToken (the most important component)
A move rendered in book text or a move list. Mono, 600 weight, 1px/4px padding, `rounded-sm`, always a real `<button>` (keyboard focusable).

| State | Style | Meaning |
|---|---|---|
| `current` | `bg-primary/12 text-foreground`, 2px `primary` ring. A review's colour still shows | The position on the board |
| `played` | `text-dim` | Moves before the current one |
| `ahead` | `text-muted`, text after it at reduced emphasis | Not reached yet |
| `hidden` | `bg-raised text-faint`, shows `6…?` | Guess-the-move is on and this is the next move |
| `variation` | `text-info`, smaller (13px) inside an indented block with a 2px `line-strong` left rule | Side line |
| `unreadable` | `text-error`, dotted 2px underline | Parser couldn't read it; click opens fix |
| `flagged` | 1px `info` inset outline | Engine disagrees with the book (only once reached) |
| `hint` | `text-primary` with 1px `primary/50` underline | A move mentioned in prose ("f3, Qd2") that can be previewed |

Hover on any non-current token: `bg-selection`.

### Board
Wrapper around chessground. Props: `fen`, `orientation`, `lastMove`, `shapes`, `movable`, `onMove`, `highlight` (`mistake | hint`), `badge` (a review's label for the last move). Coordinates in `faint`, 9.5px mono. `--shadow-board`, 4px radius. Used everywhere a board appears; never draw boards by hand.

### MiniBoard
Static, non-interactive board for cards and inline diagrams (96–200 px). Rendered from FEN by the same renderer at small size, `aria-label` describing the position ("Diagram 34, after 6.Be3").

### EvalBar
Vertical (desktop, 28 px wide, with the score written in it and a mark at the middle) or horizontal (phone, 12 px high). `eval-black` track, `eval-white` fill from White's side. `role="img"` with an `aria-label` like "Engine evaluation: +0.34, slight advantage for White". Hidden unless the engine is on.

### MoveList
One row per move in mono: number, White, Black, in straight columns. The current move uses MoveToken `current`. Comments and variations have full-width rows under the move they belong to. Scrolls within its panel; the current move is kept in view. After a review, `?!`, `?` and `??` follow the move as small signs in the `mark-*` colours, and the move takes the matching text colour; each is read out as a word.

### MoveBadge
What a review thought of a move, as a round sign: book, star (best), thumb (excellent), tick (good), `?!`, `?`, `??`, in `dim`, `ok` and the `mark-*` colours. On the board it sits on the top right corner of the square just moved to, after the piece arrives. Always with the word nearby.

### EvalGraph, MoveVerdict, ReviewSummary (a reviewed game)
EvalGraph: who was better over the game, as a slider, so it works by keyboard. MoveVerdict: the label of the move on the board, with the engine's choice when there was a better one. ReviewSummary: accuracy and the count of each label, per side. Say "engine's choice", never that a player was wrong.

### VariationPath
Breadcrumb under the board: "**Main line** · move 6 · page 87", or "Main line › 6…e6 (variation)" with a "Back to main line" secondary button.

### GuessPrompt
`accent-soft` card: "Your move: what does Black play?", the score, and a "Reveal" secondary button. After a guess: ✓ "That's the book move" (`ok`) or "The book plays 6…e5" with your move shown struck through.

### StatusRow (paste results)
Glyph + content + right-aligned note. ✓ `ok` read, – `muted` skipped, … `muted` waiting, ✗ `error` can't read. Never colour alone: the glyph always carries the state.

### AISuggestion
`info-soft` card with an "AI" chip, the original token struck through in `error`, arrow, suggested move in mono, "legal here ✓" in `ok`, a one-line reason, and Accept / "Type it myself" buttons. A footnote states that suggestions are checked against the board.

### GradeButtons (Study)
Four equal buttons: Again, Hard, Good, Easy, each showing its next interval in mono beneath. Again has an `error` border; Easy an `ok` border; Hard and Good are neutral. Keyboard 1–4.

### Tag
`rounded-sm`, 10.5–11px, 3px/7px padding. Default `bg-line-soft text-dim`; highlighted `bg-selection text-primary`; mistake `error-soft text-error`.

### BookCover
Generated cover when a book has none: a coloured block (from a fixed set of six muted cover colours, `cover-1` to `cover-6`, with `on-cover` text, the same in both themes), serif title, a spine shadow (`inset 7px 0 0 rgb(0 0 0 / .22)`), and a thin progress bar at the bottom. Real covers (from the EPUB or Open Library) use the same frame.

### ProgressBar
5 px high, `bg-line` track, `bg-primary` fill, percentage in mono `muted` beside it.

### Field, Toggle, Radio, Checkbox
Inputs: `bg-card border border-line-strong rounded-md`, focus border `primary` plus a 2px `primary/25` ring. Native checkbox/radio with `accent-color: var(--accent)`. Labels always visible or visually-hidden; never placeholder-only.

### Banner and Toast
Banner: full-width soft fill of its status colour, 1px border of the colour at 30%, glyph first. Toast: bottom-right, `bg-card`, `--shadow-pop`, announced through `aria-live="polite"`, auto-dismiss after 2.5 s.

### Kbd
`bg-raised border border-line-strong rounded-sm`, mono 10–11px. Used in the guess button ("G") and help.

## 7. Iconography

[Phosphor](https://phosphoricons.com) (`@phosphor-icons/react`, replaces the template's Lucide), 18 px, `currentColor`. Use the `*Icon` exports (`HouseIcon`, not the deprecated `House`). Weight `regular` everywhere; `fill` only for the active nav item, which also gets the `selection` background and a semibold label, so the state never rests on the icon alone. Decorative icons get `aria-hidden`. Fixed meanings: `HouseIcon` Home, `ArrowCounterClockwiseIcon` Study, `SquaresFourIcon` Analysis, `BookOpenIcon` Books, `TagIcon` Notes, `GearIcon` Settings. Text glyphs for states: ✓ – … ✗ › ← →. Chess pieces come from chessground's piece set, never from emoji or Unicode in the real app (the mockups use Unicode only as placeholders).

## 8. Motion

Minimal. 120 ms ease-out for panel and toast entry. Board piece movement uses chessground's built-in animation (200 ms). `prefers-reduced-motion` turns off piece animation and all transitions.

## 9. Screen notes

| Screen | Mockup | Notes |
|---|---|---|
| Home | `Home.dc.html` | Continue-reading card shows a MiniBoard of the exact stopped position. Empty state (no books yet) shows the three start options from `Welcome.dc.html`. "Connect your games" is a dashed optional card and disappears once connected. |
| Study | `Review.dc.html` | One card at a time. The board shows the position before the move; you play. Wrong answer marks your move with `sq-mistake`. The explanation panel appears only after you answer. Openings sit between today's cards and the puzzles; choosing one shows a small board per popular opening, and its page has ticked lines with one primary "Learn" button that stays at the bottom. |
| Analysis | `Main.dc.html` | Board, eval bar (hidden by default), review panel above the moves once reviewed, explorer (when shown) above the moves, moves and notes on the right. |
| Analysis list | `Library.dc.html` | Filters: All, each imported player, Pasted. Background analysis bar only when games are connected (v2). |
| Prepare | none | As Analysis, with MoveScores above the moves: move, games, and a won/drew/lost bar in `ok`, `line-soft` and `error` tints with the percentages written in. The explorer's Masters tab uses the same rows with `eval-white`, `line-soft` and `eval-black`, and the average rating. |
| Books shelf | `Shelf.dc.html` | Continue-reading hero, import progress per chapter, shelf grid, drop zone. |
| Reader | `Reader.dc.html` | Focus-mode rail. Serif text in a `paper` column, board on the right. See MoveToken states. Diagrams render as MiniBoards with a "matches the board" check (v2). |
| Paste | `Paste.dc.html` | Three numbered steps left to right: paste and start point, what was read (StatusRows + AISuggestion), preview and add. |
| Notes | `Concepts.dc.html` | Tag sidebar + source filter, note cards with MiniBoards. Mistake notes use an `error/30` border. |
| Phone | `Mobile.dc.html` | Board full width at the top, horizontal eval bar, scrolling move strip, note, bottom tabs. |
| Landing (parked) | `Welcome.dc.html` | Future public landing page. Not part of the app routes. |

## 10. Accessibility checklist

- Every move is a focusable `<button>`; arrow keys step through moves (← → for move, ↑ ↓ to enter/leave variations, Home/End for start/end).
- Board moves are possible by keyboard (a move text field, out of sight until it's reached with Tab).
- Focus is visible: 2px `primary` outline at 2px offset on `:focus-visible`.
- Board position changes are announced in an `aria-live` region ("6.Be3. Bishop to e3.").
- Icon-only buttons and rail items have `aria-label`s; MiniBoards and the eval bar have descriptive labels.
- No colour-only meaning: MoveToken states also differ by fill, underline style or outline; StatusRows always have a glyph.
- Both themes pass AA for all text tokens (§2). `faint` is never used for text.
- `prefers-color-scheme` (theme "system") and `prefers-reduced-motion` are respected.
