import JSZip from 'jszip';

import { resolvePath, textOf, toBookNodes } from './content';
import { openEpub } from './open';

const CONTAINER = `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OPS/book.opf"/></rootfiles></container>`;
const OPF = `<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/">
<metadata><dc:title>  My
 System </dc:title><dc:creator>A. N.</dc:creator><dc:identifier>urn:isbn:978-1-84600-000-0</dc:identifier></metadata>
<manifest>
<item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
<item id="c1" href="text/one%20a.xhtml"/><item id="c2" href="text/two.xhtml"/><item id="x" href="text/x.xhtml"/>
</manifest><spine toc="ncx"><itemref idref="c1"/><itemref idref="c2"/><itemref idref="x" linear="no"/></spine></package>`;
const NAV = `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol><li><a href="text/one%20a.xhtml">The <b>centre</b></a></li><li><a href="text/one%20a.xhtml#b">Part</a></li></ol></nav></body></html>`;
const NCX = `<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><navMap><navPoint><navLabel><text>Second</text></navLabel><content src="text/two.xhtml"/></navPoint></navMap></ncx>`;

async function epub(files: Record<string, string> = {}) {
  const zip = new JSZip();
  const all = {
    'META-INF/container.xml': CONTAINER,
    'OPS/book.opf': OPF,
    'OPS/nav.xhtml': NAV,
    'OPS/toc.ncx': NCX,
    'OPS/text/one a.xhtml': `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>1.<img src="../n.png" alt="N"/>f3</p></body></html>`,
    'OPS/text/two.xhtml': `<html><body><p>Broken&nbsp;page<br>here</body></html>`,
    'OPS/text/x.xhtml': '<html/>',
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    if (text) zip.file(name, text);
  }
  const data = await zip.generateAsync({ type: 'arraybuffer' });
  return { arrayBuffer: async () => data } as Blob;
}

describe('openEpub', () => {
  it('reads details, contents and sections', async () => {
    const book = await openEpub(await epub());
    expect(book.info).toMatchObject({
      title: 'My System',
      author: 'A. N.',
      isbn: '9781846000000',
      pageCount: 2,
    });
    expect(book.info.chapters).toEqual([
      { title: 'The centre', page: 1, epubHref: 'OPS/text/one a.xhtml' },
      { title: 'Section 2', page: 2, epubHref: 'OPS/text/two.xhtml' },
    ]);
    expect(textOf(await book.section(1))).toContain('1.Nf3');
    // Not valid XHTML, still readable.
    expect(textOf(await book.section(2))).toContain('Broken page');
  });

  it('falls back to the older contents file', async () => {
    const book = await openEpub(await epub({ 'OPS/nav.xhtml': '' }));
    expect(book.info.chapters.map((c) => c.title)).toEqual([
      'Section 1',
      'Second',
    ]);
  });

  it('explains copy protection, but allows scrambled fonts', async () => {
    const encrypted = (algorithm: string) =>
      epub({
        'META-INF/encryption.xml': `<encryption xmlns:enc="http://www.w3.org/2001/04/xmlenc#"><enc:EncryptedData><enc:EncryptionMethod Algorithm="${algorithm}"/></enc:EncryptedData></encryption>`,
      });
    await expect(
      openEpub(await encrypted('http://www.w3.org/2001/04/xmlenc#aes128-cbc')),
    ).rejects.toThrow('DRM');
    await expect(
      openEpub(await encrypted('http://www.idpf.org/2008/embedding')),
    ).resolves.toBeDefined();
  });

  it('refuses files that are not EPUBs', async () => {
    const junk = { arrayBuffer: async () => new ArrayBuffer(9) } as Blob;
    await expect(openEpub(junk)).rejects.toThrow('damaged');
    await expect(
      openEpub(await epub({ 'META-INF/container.xml': '' })),
    ).rejects.toThrow('complete');
  });
});

describe('toBookNodes', () => {
  const read = (html: string) =>
    toBookNodes(
      new DOMParser().parseFromString(html, 'text/html').body,
      'OPS/text/a.xhtml',
    );

  it('keeps text and structure, and nothing that could run or load', () => {
    const nodes = read(
      '<p onclick="x()" style="color:red">Play <b>1.e4</b> <a href="javascript:x()">now</a></p>' +
        '<script>x()</script><iframe src="https://a.b"></iframe><svg onload="x()"><image href="../d.png"/></svg>' +
        '<img src="https://a.b/c.png" alt="Diagram"><img src="data:image/svg+xml,x">',
    );
    expect(nodes).toEqual([
      {
        tag: 'p',
        children: ['Play ', { tag: 'strong', children: ['1.e4'] }, ' now'],
      },
      { tag: 'img', children: [], src: 'OPS/d.png', alt: '' },
      'Diagram',
    ]);
  });

  it('resolves paths', () => {
    expect(resolvePath('OPS/text/a.xhtml', '../img/b%20c.png#x')).toBe(
      'OPS/img/b c.png',
    );
    expect(resolvePath('a.xhtml', '#here')).toBe('a.xhtml');
  });
});
