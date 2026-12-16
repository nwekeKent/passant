import { detectFormat, titleFromName } from './read-file';

const blob = (text: string) =>
  ({
    slice: () => ({
      arrayBuffer: async () => new TextEncoder().encode(text).buffer,
    }),
  }) as unknown as Blob;

describe('detectFormat', () => {
  it('goes by what is in the file', async () => {
    expect(await detectFormat(blob('%PDF-1.7'))).toBe('pdf');
    expect(await detectFormat(blob('PK\u0003\u0004'))).toBe('epub');
    expect(await detectFormat(blob('hello'))).toBeUndefined();
  });
});

describe('titleFromName', () => {
  it.each([
    ['my_system-nimzowitsch.pdf', 'my system nimzowitsch'],
    ['Chess - Vol 1.EPUB', 'Chess - Vol 1'],
    ['.pdf', 'Untitled book'],
  ])('%s', (name, title) => expect(titleFromName(name)).toBe(title));
});
