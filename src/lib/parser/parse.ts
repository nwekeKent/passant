import {
  createNode,
  createTree,
  type MoveNode,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';
import { parseNagGlyph } from '@/lib/chess/nags';
import {
  fromFen,
  legalMoves,
  play,
  plyOf,
  START_FEN,
  toFen,
  type Pos,
} from '@/lib/chess/position';

import { clean } from './clean';
import {
  detectLanguage,
  looksDamaged,
  looksLikeMove,
  readings,
  suggest,
  type PieceLanguage,
} from './normalise';
import { tokenize, type Lexeme } from './tokenize';
import type {
  ParsedToken,
  ParseOptions,
  ParseResult,
  TokenStatus,
} from './types';

/** One line being read: the main line, or a variation inside it. */
type Frame = {
  /** Last move read on this line. */
  at: NodeId;
  /** The move an unbracketed line is an option after. */
  base?: NodeId;
  /** Where the parent line stood when this one opened. */
  from: NodeId;
  started: boolean;
  /** A move couldn't be read; the rest of the line waits. */
  broken: boolean;
  /** Moves follow on directly, with no words in between. */
  linked: boolean;
  /** Opened by a move number and not by a bracket. */
  implicit: boolean;
  depth: number;
  /** A move is missing after this one. Later moves wait for it. */
  gap?: { at: NodeId };
  /** A legal move mentioned in words since the last move. */
  hint?: { index: number; san: string };
  /** The unbracketed side line that was left last, if this hasn't moved on. */
  side?: { at: NodeId; base: NodeId };
};

type PendingNumber = { index: number; ply?: number; black: boolean };

type Found = { san: string; count: number; note?: string };

type Mark = Partial<Omit<ParsedToken, 'text' | 'start' | 'end'>> & {
  status: TokenStatus;
};

const MAX_PIECES = 4;

/** What's left of a text once the game it's about has ended. */
export const ANOTHER_GAME = 'another game starts here';

class Walker {
  tree: MoveTree;
  marks: Mark[];
  pages: number[] = [];

  private lexemes: Lexeme[];
  private language?: PieceLanguage;
  private fixes: (string | null | undefined)[];
  private loose: boolean;
  private frames: Frame[];
  private number?: PendingNumber;
  /** For each open bracket around plain words: did moves lead up to it? */
  private brackets: boolean[] = [];
  private comment: { text: string; end: number } = { text: '', end: 0 };
  private positions = new Map<NodeId, Pos>();
  /**
   * Every node and the move before it. The tree is ours until it's handed
   * over, so it grows in place: copying it for each move would make long
   * texts slow.
   */
  private nodes = new Map<string, { node: MoveNode; parent: NodeId }>();

  constructor(
    lexemes: Lexeme[],
    fixes: (string | null | undefined)[],
    { startFen = START_FEN, source = 'initial' }: ParseOptions,
  ) {
    this.lexemes = lexemes;
    this.fixes = fixes;
    this.loose = source === 'fen' || source === 'setup';
    this.tree = createTree(toFen(fromFen(startFen)));
    this.marks = lexemes.map(() => ({ status: 'prose', depth: 0 }));
    this.language = detectLanguage(
      lexemes.filter((l) => l.kind === 'word').map((l) => l.text),
    );
    this.frames = [
      {
        at: null,
        from: null,
        started: false,
        broken: false,
        linked: true,
        implicit: false,
        depth: 0,
      },
    ];
  }

  /* Small helpers */

  private get frame(): Frame {
    return this.frames[this.frames.length - 1];
  }

  private position(id: NodeId): Pos {
    let pos = this.positions.get(id);
    if (!pos) {
      pos = fromFen(this.node(id)?.fenAfter ?? this.tree.startFen);
      this.positions.set(id, pos);
    }
    return pos;
  }

  /** Ply of the move that would be played after `id`. */
  private nextPly(id: NodeId): number {
    return plyOf(this.position(id)) + 1;
  }

  private mark(index: number, status: TokenStatus, extra: Partial<Mark> = {}) {
    this.marks[index] = { status, depth: this.frame.depth, ...extra };
  }

  private edit(id: NodeId, change: (node: MoveNode) => void) {
    const node = this.node(id);
    if (node) change(node);
  }

  private node(id: NodeId): MoveNode | undefined {
    return id === null ? undefined : this.nodes.get(id)?.node;
  }

  private before(id: NodeId): NodeId {
    return id === null ? null : (this.nodes.get(id)?.parent ?? null);
  }

  /** The move on the current line that the numbered one is an option to. */
  private ancestorBefore(frame: Frame, ply: number): NodeId | undefined {
    for (let id = frame.at; ; id = this.before(id)) {
      const next = this.nextPly(id);
      if (next === ply) return id;
      if (id === null || next < ply) return undefined;
    }
  }

  private looksLikeMove(index: number, afterNumber: boolean): boolean {
    const lexeme = this.lexemes[index];
    if (!lexeme || lexeme.kind !== 'word') return false;
    if (this.fixes[index]) return true;
    if (this.fixes[index] === null) return false;
    return (
      looksLikeMove(lexeme.text, this.language) ||
      looksDamaged(lexeme.text, afterNumber) ||
      (afterNumber && this.join(index, 2).some(Boolean))
    );
  }

  /**
   * The text of 2, 3… neighbouring pieces put together, where the result has
   * the form of a move: "ex f4", "N f3", "Nf 3".
   */
  private join(index: number, from = 2): (string | undefined)[] {
    const out: (string | undefined)[] = [];
    let text = this.lexemes[index].text;
    if (text.length > 4) return out;
    for (let n = 2; n <= MAX_PIECES; n++) {
      const piece = this.lexemes[index + n - 1];
      const usable =
        piece &&
        piece.text.length <= 4 &&
        this.fixes[index + n - 1] === undefined &&
        (piece.kind === 'word' ||
          (piece.kind === 'nag' && piece.text === '=') ||
          (piece.kind === 'number' && !piece.dotted && !!piece.value));
      if (!usable) break;
      text += piece.text;
      if (n >= from) {
        out[n] = looksLikeMove(text, this.language) ? text : undefined;
      }
    }
    return out;
  }

  /** Find a legal move at this token, putting pieces together if needed. */
  private find(index: number, pos: Pos): Found | undefined {
    const attempt = (text: string): Found | undefined => {
      for (const { san, note } of readings(text, this.language)) {
        const result = play(pos, san);
        if (!('error' in result)) return { san: result.san, count: 1, note };
      }
      return undefined;
    };
    const { text } = this.lexemes[index];
    const single = attempt(text);
    if (single) return single;
    const joined = this.join(index);
    for (let n = 2; n < joined.length; n++) {
      const found = joined[n] && attempt(joined[n]!);
      if (found) {
        const pieces = this.lexemes.slice(index, index + n).map((l) => l.text);
        return { ...found, count: n, note: `joined “${pieces.join(' ')}”` };
      }
    }
    return undefined;
  }

  /* Comments: the words between moves, kept on the move before them. */

  private addWords(index: number) {
    const { text, start, end } = this.lexemes[index];
    const gap = this.comment.text && start > this.comment.end ? ' ' : '';
    this.comment = { text: this.comment.text + gap + text, end };
  }

  private flushComment() {
    const text = this.comment.text.trim();
    this.comment = { text: '', end: 0 };
    if (!/[\p{L}\d]/u.test(text)) return;
    const { started, at, depth, broken } = this.frame;
    if (broken) return;
    if (started) {
      this.edit(at, (n) => {
        n.comment = n.comment ? `${n.comment} ${text}` : text;
      });
    } else if (depth === 0) {
      this.tree.comment = text;
    } else {
      // Words before a variation's first move stay with the move it's on.
      this.edit(at, (n) => {
        n.comment = n.comment ? `${n.comment} ${text}` : text;
      });
    }
  }

  private prose(index: number) {
    this.mark(index, 'prose');
    this.addWords(index);
    this.frame.linked = false;
  }

  /* Playing moves */

  private push(san: string): string {
    this.flushComment();
    const { frame } = this;
    const pos = this.position(frame.at);
    const played = play(pos, san);
    if ('error' in played) throw new Error(played.error);
    const siblings = this.node(frame.at)?.children ?? this.tree.root;
    let node = siblings.find((n) => n.uci === played.uci);
    if (!node) {
      node = createNode(played);
      this.nodes.set(node.id, { node, parent: frame.at });
      this.positions.set(node.id, played.pos);
      siblings.push(node);
    }
    // A variation written ahead of the main move must not displace it.
    if (frame.depth === 0 && siblings[0] !== node) {
      siblings.splice(siblings.indexOf(node), 1);
      siblings.unshift(node);
    }
    frame.at = node.id;
    frame.started = true;
    frame.linked = true;
    frame.hint = undefined;
    frame.side = undefined;
    return node.id;
  }

  private accept(index: number, found: Found, note?: string) {
    const nodeId = this.push(found.san);
    const notes = [note, found.note].filter(Boolean).join(', ') || undefined;
    this.mark(index, 'move', { san: found.san, nodeId, note: notes });
    for (let i = 1; i < found.count; i++) {
      this.mark(index + i, 'move', { san: '', nodeId });
    }
  }

  /** The text skips one move. Offer those it gives elsewhere for that turn. */
  private failMissing(index: number, ply: number) {
    const pos = this.position(this.frame.at);
    const suggestions = new Set<string>();
    this.lexemes.forEach((_, i) => {
      if (this.numberedPly(i) !== ply - 1) return;
      const found = this.find(i + 1, pos);
      const result = found && play(pos, found.san);
      if (result && !('error' in result) && this.find(index, result.pos)) {
        suggestions.add(found.san);
      }
    });
    this.flushComment();
    this.frame.linked = true;
    this.mark(index, 'unreadable', {
      note: `${pos.turn === 'white' ? 'White' : 'Black'}'s move ${Math.ceil((ply - 1) / 2)} is missing`,
      missing: true,
      suggestions: [...suggestions].slice(0, 4),
    });
  }

  /** Ply of the move announced by the number at `index`, if it is one. */
  private numberedPly(index: number): number | undefined {
    const { kind, value, black } = this.lexemes[index];
    if (kind !== 'number' || !value || !this.looksLikeMove(index + 1, true)) {
      return undefined;
    }
    return value * 2 - (black ? 0 : 1);
  }

  private nextNumberedPly(index: number): number | undefined {
    for (let i = index + 1; i < this.lexemes.length; i++) {
      const ply = this.numberedPly(i);
      if (ply) return ply;
    }
    return undefined;
  }

  private fail(index: number, note: string, pos?: Pos) {
    this.flushComment();
    this.frame.broken = true;
    this.frame.linked = true;
    const legal = pos ? legalMoves(pos).map((m) => m.san) : [];
    this.mark(index, 'unreadable', {
      note,
      suggestions: suggest(this.lexemes[index].text, legal, this.language),
    });
  }

  /** Play what the reader typed for this token: one or more moves. */
  private applyFix(index: number, fix: string, ply?: number): boolean {
    let pos = this.position(this.frame.at);
    const moves: string[] = [];
    for (const word of fix.split(/\s+|(?<=\d\.+)(?=\D)/)) {
      if (!word || /^\d*\.*$/.test(word)) continue;
      const played = readings(word, this.language)
        .map(({ san }) => play(pos, san))
        .find((r) => !('error' in r));
      if (!played || 'error' in played) return false;
      pos = played.pos;
      moves.push(played.san);
    }
    if (moves.length === 0) return false;
    // What was typed came before this move, so the move itself still counts.
    if (plyOf(pos) + 1 === ply) {
      const own = this.find(index, pos);
      if (own) moves.push(own.san);
    }
    let nodeId = '';
    for (const san of moves) nodeId = this.push(san);
    this.mark(index, 'move', {
      san: moves.join(' '),
      nodeId,
      note: 'typed by you',
    });
    return true;
  }

  /* Frames */

  private openFrame(implicit: boolean, at: NodeId, from: NodeId) {
    const parent = this.frame;
    this.frames.push({
      at,
      from,
      started: false,
      broken: parent.broken && !implicit,
      linked: true,
      implicit,
      ...(implicit && { base: at }),
      depth: parent.depth + 1,
    });
  }

  private closeFrame() {
    this.flushComment();
    const { at, base, implicit, started, broken } = this.frames.pop()!;
    if (implicit && started && !broken && base !== undefined) {
      this.frame.side = { at, base };
    }
  }

  /**
   * "White could try 8.Qxb7, but 8...Qb4+ follows. 8.Nc3 c6. Now 9.Bg5": the
   * line that came second is the one the numbers go on with, so it's the line
   * being followed and the first was the aside.
   */
  private followSide({ at, base }: NonNullable<Frame['side']>) {
    const { frame } = this;
    const branch = (id: NodeId) => {
      while (id !== null && this.before(id) !== base) id = this.before(id);
      return this.node(id);
    };
    const now = branch(at);
    const old = branch(frame.at);
    const siblings = this.node(base)?.children ?? this.tree.root;
    if (now && old) {
      siblings.splice(siblings.indexOf(now), 1);
      siblings.splice(siblings.indexOf(old), 0, now);
      this.shiftDepth(old, 1);
      this.shiftDepth(now, -1);
    }
    frame.at = at;
    frame.linked = true;
    frame.side = undefined;
  }

  /** Change how deep a line and everything in it was marked. */
  private shiftDepth(line: MoveNode, by: number) {
    const ids = new Set<string>();
    const visit = (node: MoveNode) => {
      ids.add(node.id);
      node.children.forEach(visit);
    };
    visit(line);
    const shift = (mark?: Mark) => {
      if (mark) mark.depth = (mark.depth ?? 0) + by;
    };
    this.marks.forEach((mark, i) => {
      if (!mark.nodeId || !ids.has(mark.nodeId)) return;
      shift(mark);
      if (this.marks[i - 1]?.status === 'number') shift(this.marks[i - 1]);
      for (let n = i + 1; this.marks[n]?.status === 'nag'; n++) {
        shift(this.marks[n]);
      }
    });
  }

  private closeImplicit() {
    while (this.frame.implicit) this.closeFrame();
  }

  /* The walk */

  run() {
    let gameOver = false;
    for (let i = 0; i < this.lexemes.length; i++) {
      const lexeme = this.lexemes[i];
      if (
        gameOver &&
        lexeme.kind === 'number' &&
        lexeme.value === 1 &&
        this.looksLikeMove(i + 1, true)
      ) {
        this.flushComment();
        for (let j = i; j < this.lexemes.length; j++) {
          this.mark(j, 'skipped', { note: ANOTHER_GAME });
        }
        break;
      }
      switch (lexeme.kind) {
        case 'open':
          this.readOpen(i);
          break;
        case 'close':
          this.readClose(i);
          break;
        case 'result':
          this.mark(i, 'prose', { note: 'result' });
          this.frame.linked = false;
          gameOver ||= this.frames.length === 1 && this.frame.at !== null;
          break;
        case 'nag':
          this.readNag(i);
          break;
        case 'number':
          this.readNumber(i);
          break;
        case 'word': {
          i += this.readWord(i) - 1;
          break;
        }
        default:
          this.prose(i);
      }
    }
    this.flushComment();
    while (this.frames.length > 1) this.closeFrame();
  }

  private readOpen(index: number) {
    const next = this.lexemes[index + 1];
    // Brackets around plain words are part of the sentence.
    if (!this.bracketHasMoves(index)) {
      this.brackets.push(this.frame.linked);
      this.prose(index);
      return;
    }
    if (this.frame.implicit && next) this.closeImplicitIfUnlinked();
    this.flushComment();
    const { at } = this.frame;
    const before = this.before(at);
    this.openFrame(false, before, at);
    this.mark(index, 'prose');
  }

  private closeImplicitIfUnlinked() {
    if (!this.frame.linked) this.closeImplicit();
  }

  /** Whether anything up to the matching bracket could be a played move. */
  private bracketHasMoves(index: number): boolean {
    for (let i = index + 1, depth = 1; i < this.lexemes.length; i++) {
      const { kind } = this.lexemes[i];
      if (kind === 'open') depth++;
      if (kind === 'close' && --depth === 0) return false;
      const follows = this.lexemes[i - 1].kind === 'number' || i === index + 1;
      if (follows && this.looksLikeMove(i, i !== index + 1)) return true;
    }
    return false;
  }

  /** Closing brackets still to come for brackets kept as words. */
  private readClose(index: number) {
    this.number = undefined;
    const open = this.matchingOpen(index);
    const isFrame = open !== undefined && this.bracketHasMoves(open);
    if (!isFrame) {
      const linked = this.brackets.pop() ?? false;
      this.prose(index);
      this.frame.linked = linked;
      return;
    }
    this.closeImplicit();
    if (this.frames.length > 1) this.closeFrame();
    this.mark(index, 'prose');
  }

  private matchingOpen(index: number): number | undefined {
    for (let i = index - 1, depth = 1; i >= 0; i--) {
      if (this.lexemes[i].kind === 'close') depth++;
      if (this.lexemes[i].kind === 'open' && --depth === 0) return i;
    }
    return undefined;
  }

  private readNag(index: number) {
    const { text } = this.lexemes[index];
    const previous = this.marks[index - 1]?.status;
    const { frame } = this;
    if (frame.linked && (previous === 'waiting' || previous === 'unreadable')) {
      this.mark(index, 'waiting');
      return;
    }
    const glyph = text.replace('+/-', '±').replace('-/+', '∓');
    const alias: Record<string, string> = { '+=': '⩲', '=+': '⩱' };
    const nag = text.startsWith('$')
      ? Number(text.slice(1))
      : parseNagGlyph(alias[glyph] ?? glyph);
    if (
      nag === undefined ||
      !frame.started ||
      (previous !== 'move' && previous !== 'nag')
    ) {
      this.mark(index, 'prose');
      this.addWords(index);
      return;
    }
    this.mark(index, 'nag');
    this.edit(frame.at, (n) => {
      if (!n.nags?.includes(nag)) n.nags = [...(n.nags ?? []), nag];
    });
  }

  private alone(index: number): boolean {
    const { line } = this.lexemes[index];
    return (
      this.lexemes[index - 1]?.line !== line &&
      this.lexemes[index + 1]?.line !== line
    );
  }

  private readNumber(index: number) {
    const lexeme = this.lexemes[index];
    const next = this.lexemes[index + 1];
    const value = lexeme.value;
    const expected = Math.ceil(this.nextPly(this.frame.at) / 2);
    const moveFollows = this.looksLikeMove(index + 1, true);

    // "1 2.Nf3": one number, split in two.
    if (
      !lexeme.dotted &&
      next?.kind === 'number' &&
      next.dotted &&
      next.line === lexeme.line &&
      Number(`${value}${next.value}`) === expected
    ) {
      this.mark(index, 'number');
      next.value = expected;
      return;
    }

    if (!lexeme.dotted && value !== undefined) {
      if (this.readHeading(index)) return;
      const fits = moveFollows && value === expected;
      if (this.alone(index) && !fits) {
        this.skipPage(index);
        return;
      }
    }

    if (lexeme.confused && value !== expected) {
      this.prose(index);
      return;
    }

    if (moveFollows) {
      this.mark(index, 'number', {
        note: lexeme.confused ? `read as ${value}.` : undefined,
      });
      this.number = {
        index,
        black: !!lexeme.black,
        ply:
          value === undefined ? undefined : value * 2 - (lexeme.black ? 0 : 1),
      };
      return;
    }

    if (this.frame.linked && !lexeme.dotted && this.frame.started) {
      this.mark(index, 'skipped', {
        note: 'a number that isn’t a move number',
      });
      return;
    }
    this.prose(index);
  }

  private skipPage(index: number, note = 'looks like a page number') {
    this.mark(index, 'skipped', { note });
    this.pages.push(this.lexemes[index].value!);
  }

  /** "86 THE ENGLISH ATTACK": a page number beside a title, on its own line. */
  private readHeading(index: number): boolean {
    const { line, value } = this.lexemes[index];
    if (!value || value > 999) return false;
    let first = index;
    let last = index;
    while (this.lexemes[first - 1]?.line === line) first--;
    while (this.lexemes[last + 1]?.line === line) last++;
    if (index !== first && index !== last) return false;
    const words = this.lexemes
      .slice(first, last + 1)
      .filter((l) => l.kind === 'word');
    const title =
      words.length > 0 &&
      // "Game 3" is a label for what follows.
      !/^(?:game|example|diagram|exercise|chapter|part|move)$/i.test(
        words.at(-1)!.text,
      ) &&
      words.length <= 8 &&
      last - first === words.length &&
      words.every(
        (w) =>
          /^\p{L}[\p{L}'’-]*$/u.test(w.text) &&
          !looksLikeMove(w.text, this.language) &&
          (w.text === w.text.toUpperCase() ||
            (/^\p{Lu}\p{Ll}{2}/u.test(w.text) && index === last)),
      );
    if (!title) return false;
    for (let i = first; i <= last; i++) {
      if (i !== index) this.mark(i, 'skipped', { note: 'page heading' });
    }
    // With the number last, its words were already taken for a comment.
    if (index === last) {
      const heading = words.map((w) => w.text).join(' ');
      this.comment.text = this.comment.text.replace(
        new RegExp(`\\s*${heading}$`),
        '',
      );
    }
    this.skipPage(index);
    return true;
  }

  /** Read a word. Returns how many lexemes it used. */
  private readWord(index: number): number {
    if (this.marks[index].status === 'skipped') return 1;
    const number = this.number;
    this.number = undefined;
    const fix = this.fixes[index];
    if (fix === null) {
      this.mark(index, 'skipped', { note: 'skipped by you' });
      return 1;
    }
    if (/^e\.?p\.?$/i.test(this.lexemes[index].text) && this.frame.linked) {
      this.mark(index, 'prose');
      return 1;
    }

    const inSequence = number !== undefined || this.frame.linked;
    // Right after a move, or a number, anything odd is a damaged move.
    const before = this.marks[index - 1]?.status;
    const expectsMove =
      number !== undefined ||
      (this.frame.linked &&
        (before === 'move' || before === 'unreadable' || before === 'waiting'));
    const looks = this.looksLikeMove(index, expectsMove);
    if (!inSequence) return this.readMention(index);

    if (!looks) {
      // "B e3" with no number before it.
      const joined =
        this.frame.linked && !this.frame.broken
          ? this.find(index, this.position(this.frame.at))
          : undefined;
      if (joined) {
        this.accept(index, joined);
        return joined.count;
      }
      this.prose(index);
      return 1;
    }
    return number?.ply === undefined
      ? this.readUnnumbered(index, number)
      : this.readNumbered(index, number as Required<PendingNumber>);
  }

  /** A move named in a sentence: previewable if legal, otherwise words. */
  private readMention(index: number): number {
    const { frame } = this;
    const { text } = this.lexemes[index];
    let found: Found | undefined;
    let from = this.position(frame.at);
    if (!frame.broken && looksLikeMove(text, this.language)) {
      const pos = from;
      // "White plans f3" is said when it's Black's turn.
      const other = passTurn(pos);
      found = this.find(index, pos);
      if (!found && other) {
        found = this.find(index, other);
        from = other;
      }
    }
    this.prose(index);
    if (found?.count === 1) {
      const played = play(from, found.san);
      this.mark(index, 'hint', {
        san: found.san,
        ...(!('error' in played) && {
          hint: { uci: played.uci, at: frame.at, fen: toFen(played.pos) },
        }),
      });
      frame.hint = { index, san: found.san };
    }
    return 1;
  }

  /** Play at the current position, or say why not. */
  private playHere(index: number, note?: string, ply?: number): number {
    const { frame } = this;
    const fix = this.fixes[index];
    if (frame.broken) {
      this.mark(index, 'waiting');
      frame.linked = true;
      return 1;
    }
    if (fix) {
      if (!this.applyFix(index, fix, ply)) {
        this.fail(index, `“${fix}” isn't legal here`, this.position(frame.at));
      }
      return 1;
    }
    const pos = this.position(frame.at);
    const found = this.find(index, pos);
    if (found) {
      this.accept(index, found, note);
      return found.count;
    }
    const { text } = this.lexemes[index];
    this.fail(
      index,
      looksLikeMove(text, this.language)
        ? `${text} isn't legal here`
        : "can't read this as a move",
      pos,
    );
    return 1;
  }

  private gapOpen({ gap, at }: Frame): boolean {
    return gap !== undefined && gap.at === at;
  }

  private readUnnumbered(index: number, number?: PendingNumber): number {
    const { frame } = this;
    if (this.gapOpen(frame) && frame.linked && !this.fixes[index]) {
      this.mark(index, 'waiting');
      return 1;
    }
    // "when . . . Qh4 follows" in a sentence: only words if it doesn't fit.
    if (
      number &&
      !frame.linked &&
      !frame.broken &&
      !this.fixes[index] &&
      (this.position(frame.at).turn === 'white' ||
        !this.find(index, this.position(frame.at)))
    ) {
      return this.mention(index, number.index);
    }
    if (frame.depth > 0 && !frame.started && !frame.broken) {
      // "(Bg5" is an option to the move before; failing that, what follows it.
      const turn = this.position(frame.at).turn;
      const wrongSide = number?.black && turn === 'white';
      if (wrongSide || !this.find(index, this.position(frame.at))) {
        const after = this.position(frame.from);
        if (
          (!number?.black || after.turn === 'black') &&
          this.find(index, after)
        ) {
          frame.at = frame.from;
        }
      }
    }
    return this.playHere(index);
  }

  private readNumbered(index: number, number: Required<PendingNumber>): number {
    const { ply } = number;
    const lineStart =
      this.lexemes[number.index - 1]?.line !== this.lexemes[number.index].line;

    // Words ended an unbracketed side line. It goes on only if this is still
    // the same sentence and the number still fits it.
    if (this.frame.implicit && !this.frame.linked) {
      const goesOn =
        !this.sentenceEnded(number.index) && this.fits(this.frame, index, ply);
      if (!goesOn) this.closeImplicit();
    }

    const { frame } = this;
    if (!frame.started && frame.depth > 0) {
      return this.startVariation(index, number);
    }

    // A text that starts elsewhere than the board.
    if (this.frames.length === 1 && !frame.started && !frame.broken) {
      const expected = this.nextPly(frame.at);
      if (ply !== expected) {
        if (this.loose && (ply - expected) % 2 === 0) this.renumber(ply);
        else if (!this.fixes[index]) {
          this.fail(
            index,
            `the text starts at move ${Math.ceil(ply / 2)}, but the board is at move ${Math.ceil(expected / 2)}`,
          );
          if (ply > expected) this.marks[index].missing = true;
          this.marks[index].wrongStart = true;
          return 1;
        }
      }
    }

    const { side } = frame;
    if (
      side &&
      !frame.broken &&
      ply >= this.nextPly(frame.at) &&
      !this.fits(frame, index, ply) &&
      this.nextPly(side.at) === ply &&
      this.find(index, this.position(side.at))
    ) {
      this.followSide(side);
    }
    if (this.nextPly(frame.at) === ply) return this.playHere(index);

    if (this.gapOpen(frame) && ply > this.nextPly(frame.at)) {
      this.mark(index, 'waiting');
      frame.linked = true;
      return 1;
    }

    // The number fits a line further out: this one was never closed.
    for (let n = this.frames.length - 2; n >= 0; n--) {
      const outer = this.frames[n];
      if (this.fits(outer, index, ply)) {
        const bracket = this.frames.slice(n + 1).some((f) => !f.implicit);
        while (this.frames.length - 1 > n) this.closeFrame();
        return this.playHere(
          index,
          bracket ? 'the “(” before this was never closed' : undefined,
        );
      }
    }
    if (frame.broken) return this.playHere(index);

    const expected = this.nextPly(frame.at);
    // "The best move. e5 2.Nf3": the mention was the move after all.
    if (ply === expected + 1 && frame.hint) {
      const { hint } = frame;
      const result = play(this.position(frame.at), hint.san);
      if (!('error' in result) && this.find(index, result.pos)) {
        this.dropFromComment(hint.index);
        this.accept(hint.index, { san: hint.san, count: 1 });
        return this.playHere(index);
      }
    }

    if (this.fixes[index]) return this.playHere(index, undefined, ply);

    const previous = this.marks[number.index - 1]?.status;
    const direct = previous === 'move' || previous === 'nag';
    const sameSide = (ply - expected) % 2 === 0;
    const here = this.find(index, this.position(frame.at));
    const typo = sameSide && here && this.isTypo(index, expected, ply);
    if (typo && (direct || ply > expected)) {
      return this.playHere(
        index,
        `numbered ${Math.ceil(ply / 2)}, read as ${Math.ceil(expected / 2)}`,
      );
    }

    if (ply < expected) {
      const base = this.ancestorBefore(frame, ply);
      if (base !== undefined && this.find(index, this.position(base))) {
        this.flushComment();
        this.openFrame(true, base, frame.at);
        const used = this.playHere(index);
        this.closeIfRejoined();
        return used;
      }
      if (!direct) return this.mention(index, number.index);
    } else if (ply === expected + 1) {
      // "watch out for 12...f5" is in passing if move 12 is still to come.
      if (!direct && this.nextNumberedPly(index) === expected) {
        return this.mention(index, number.index);
      }
      this.failMissing(index, ply);
      if (direct) frame.broken = true;
      else frame.gap = { at: frame.at };
      return 1;
    } else if (
      !direct &&
      (!lineStart || !this.sentenceEnded(number.index)) &&
      !this.looksLikeMove(index + 1, false)
    ) {
      // "with the idea of 12.f4": a later move, named in passing.
      return this.mention(index, number.index);
    }

    this.fail(
      index,
      `this is numbered ${Math.ceil(ply / 2)}, but move ${Math.ceil(expected / 2)} comes next`,
      this.position(frame.at),
    );
    return 1;
  }

  /** The move, and its number, are only words here. */
  private mention(index: number, numberIndex: number): number {
    this.mark(numberIndex, 'prose');
    this.addWords(numberIndex);
    const used = this.readMention(index);
    if (this.marks[index].status === 'prose') {
      this.mark(index, 'skipped', { note: 'mentioned, not part of the line' });
    }
    return used;
  }

  private dropFromComment(index: number) {
    const { text } = this.lexemes[index];
    if (this.comment.text.endsWith(text)) {
      this.comment.text = this.comment.text.slice(0, -text.length).trimEnd();
    }
  }

  /** A side line that repeats the line it left has led back into it. */
  private closeIfRejoined() {
    const { frame } = this;
    const parent = this.frames[this.frames.length - 2];
    if (frame.implicit && parent?.at === frame.at) {
      this.frames.pop();
      parent.linked = true;
    }
  }

  private startVariation(
    index: number,
    { ply }: Required<PendingNumber>,
  ): number {
    const { frame } = this;
    if (frame.broken) return this.playHere(index);
    const parent = { ...frame, at: frame.from };
    const base = this.ancestorBefore(parent, ply);
    if (base === undefined) {
      if (this.fixes[index]) return this.playHere(index);
      this.fail(
        index,
        `move ${Math.ceil(ply / 2)} doesn't follow from the line before it`,
      );
      return 1;
    }
    frame.at = base;
    return this.playHere(index);
  }

  /** Whether a full stop came between the last move and this number. */
  private sentenceEnded(index: number): boolean {
    for (let i = index - 1; i >= 0 && this.marks[i].status !== 'move'; i--) {
      const { kind, text } = this.lexemes[i];
      if (kind === 'punctuation' && /[.;]/.test(text)) return true;
    }
    return false;
  }

  private fits(frame: Frame, index: number, ply: number): boolean {
    return (
      !frame.broken &&
      this.nextPly(frame.at) === ply &&
      this.find(index, this.position(frame.at)) !== undefined
    );
  }

  /** The next numbers carry on from where we are, so this one was misprinted. */
  private isTypo(index: number, expected: number, ply: number): boolean {
    for (let i = index + 1; i < this.lexemes.length; i++) {
      const { kind, value, dotted } = this.lexemes[i];
      if (kind === 'open' || kind === 'close') return false;
      if (kind !== 'number' || !value || !dotted) continue;
      if (!this.looksLikeMove(i + 1, true)) continue;
      const next = this.numberedPly(i)!;
      const printed = Math.ceil(ply / 2);
      return (
        value !== printed + 1 &&
        (next === expected + 1 || next === expected + 2)
      );
    }
    return false;
  }

  /** Take the text's numbering for a position that came without its own. */
  private renumber(ply: number) {
    const fields = this.tree.startFen.split(' ');
    fields[5] = String(Math.ceil(ply / 2));
    this.tree = { ...this.tree, startFen: fields.join(' ') };
    this.positions.clear();
  }
}

/** The same position with the other side to move, if that's legal. */
function passTurn(pos: Pos): Pos | undefined {
  const fields = toFen(pos).split(' ');
  fields[1] = fields[1] === 'w' ? 'b' : 'w';
  fields[3] = '-';
  try {
    return fromFen(fields.join(' '));
  } catch {
    return undefined;
  }
}

/**
 * Read moves out of messy text. Every move in the tree has been checked
 * against the position it's played in; whatever can't be read is marked.
 */
export function parseText(
  raw: string,
  options: ParseOptions = {},
): ParseResult {
  const { text, map } = clean(raw);
  const lexemes = tokenize(text);
  const starts = lexemes.map((l) => map[l.start]);
  const fixes = starts.map((start) => options.fixes?.[start]);

  const walker = new Walker(lexemes, fixes, options);
  walker.run();

  const tokens: ParsedToken[] = [];
  lexemes.forEach((lexeme, i) => {
    // One pasted character can become several ("…" is three dots) and be
    // shared by two pieces. The first keeps it.
    const start = Math.max(starts[i], tokens.at(-1)?.end ?? 0);
    const last = map[lexeme.end - 1];
    const end = last + String.fromCodePoint(raw.codePointAt(last)!).length;
    const mark = walker.marks[i];
    // Later pieces of a joined move belong to its first token.
    if (mark.status === 'move' && mark.san === '') {
      const first = tokens[tokens.length - 1];
      first.end = end;
      first.text = raw.slice(first.start, end);
      return;
    }
    if (end <= start) return;
    tokens.push({
      depth: 0,
      ...mark,
      text: raw.slice(start, end),
      start,
      end,
    });
  });

  const firstProblem = tokens.findIndex((t) => t.status === 'unreadable');
  return {
    tokens,
    tree: walker.tree,
    firstProblem: firstProblem === -1 ? undefined : firstProblem,
    pages: walker.pages,
  };
}
