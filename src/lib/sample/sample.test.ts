import { mainLine } from '@/lib/chess/move-tree';
import { fromFen, gameEnd } from '@/lib/chess/position';
import { openEpub } from '@/lib/epub/open';
import { placeText } from '@/lib/epub/text';
import { readSection } from '@/lib/parser/section';

import { SAMPLE_CHAPTER, SAMPLE_TITLE } from './chapter';
import { sampleEpub } from './epub';

describe('sample chapter', () => {
  const { text, headings } = placeText(SAMPLE_CHAPTER);
  const games = readSection(text, headings);

  it('has three games that read to the mate', () => {
    expect(games.map((g) => [g.title, mainLine(g.tree).length])).toEqual([
      ['Game 1: a mate without the queen', 13],
      ['Game 2: Morphy at the opera', 33],
      ['Game 3: the Immortal Game', 45],
    ]);
    for (const { tree, tokens } of games) {
      const last = mainLine(tree).at(-1)!;
      expect(gameEnd(fromFen(last.fenAfter))).toBe('checkmate');
      expect(
        tokens.filter((t) => /unreadable|waiting|skipped/.test(t.status)),
      ).toEqual([]);
    }
  });

  it('is an EPUB that opens, and is the same every time', async () => {
    const data = await sampleEpub();
    expect(new Uint8Array(data)).toEqual(new Uint8Array(await sampleEpub()));
    const book = await openEpub({ arrayBuffer: async () => data } as Blob);
    expect(book.info).toMatchObject({ title: SAMPLE_TITLE, pageCount: 1 });
    expect(placeText(await book.section(1)).text).toContain('17.Rd8#');
  });
});
