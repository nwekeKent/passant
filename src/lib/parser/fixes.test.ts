import { shiftFixes } from './fixes';

describe('shiftFixes', () => {
  const text = '1.e4 e5 2.Nz3 Nc6 3.Bz5 a6';
  const fixes = { [text.indexOf('Nz3')]: 'Nf3', [text.indexOf('Bz5')]: 'Bb5' };

  it('moves fixes after an edit and keeps those before it', () => {
    const after = text.replace('Nc6', 'Nc6 (!)');
    expect(shiftFixes(fixes, text, after)).toEqual({
      [after.indexOf('Nz3')]: 'Nf3',
      [after.indexOf('Bz5')]: 'Bb5',
    });
  });

  it('drops a fix whose token was edited', () => {
    const after = text.replace('Nz3', 'Nc3');
    expect(shiftFixes(fixes, text, after)).toEqual({
      [after.indexOf('Bz5')]: 'Bb5',
    });
    expect(shiftFixes(fixes, text, text.replace('Nz3', 'Nz32'))).toEqual({
      [text.indexOf('Bz5') + 1]: 'Bb5',
    });
  });

  it('keeps fixes when text is added at the end, and none on new text', () => {
    expect(shiftFixes(fixes, text, `${text} 4.Ba4`)).toEqual(fixes);
    expect(shiftFixes(fixes, text, '')).toEqual({});
  });
});
