import { describe, expect, it } from 'vitest';

import { parseBookDockFileName } from '@bookorbit/types';

describe('parseBookDockFileName', () => {
  it.each([
    {
      name: 'Berserk T21 (Miura) (2007) [Digital-1920] [Manga FR] (PRiNTER-PapriKa+).cbz',
      expected: { title: 'Berserk Tome 21', seriesName: 'Berserk', seriesIndex: '21', author: 'Miura', year: 2007 },
    },
    {
      name: 'Berserk T40 (Miura) (2019) [Digital-1920] [Manga FR] (PRiNTER-PapriKa+).cbz',
      expected: { title: 'Berserk Tome 40', seriesName: 'Berserk', seriesIndex: '40', author: 'Miura', year: 2019 },
    },
    { name: 'Samurai Deeper Kyo - T30.cbz', expected: { title: 'Samurai Deeper Kyo Tome 30', seriesName: 'Samurai Deeper Kyo', seriesIndex: '30' } },
    { name: 'Samurai Deeper Kyo - T36.cbz', expected: { title: 'Samurai Deeper Kyo Tome 36', seriesName: 'Samurai Deeper Kyo', seriesIndex: '36' } },
    {
      name: 'Jujutsu Kaisen T30 (Akutami) (2025) [Manga FR].cbz',
      expected: { title: 'Jujutsu Kaisen Tome 30', seriesName: 'Jujutsu Kaisen', seriesIndex: '30', author: 'Akutami', year: 2025 },
    },
    {
      name: 'Get Backers T39 (Ayamine-Aoki) (2010) [Digital-1920u] [Manga FR] (PapriKa+).cbz',
      expected: { title: 'Get Backers Tome 39', seriesName: 'Get Backers', seriesIndex: '39', author: 'Ayamine-Aoki', year: 2010 },
    },
  ])('parses $name', ({ name, expected }) => {
    expect(parseBookDockFileName(name)).toMatchObject(expected);
  });

  it.each([
    ['Berserk T 21.cbz', 'Berserk Tome 21', '21'],
    ['Berserk Tome 21.cbz', 'Berserk Tome 21', '21'],
    ['Berserk - T21.cbz', 'Berserk Tome 21', '21'],
    ['Berserk T10.5.cbz', 'Berserk Tome 10.5', '10.5'],
    ['Berserk Vol.21.cbz', 'Berserk Vol.21', '21'],
    ['Berserk Vol 21.cbz', 'Berserk Vol 21', '21'],
    ['Berserk Volume 21.cbz', 'Berserk Volume 21', '21'],
    ['Berserk #21.cbz', 'Berserk #21', '21'],
    ['Berserk #007.cbz', 'Berserk #007', '7'],
    ['Berserk v21.cbz', 'Berserk v21', '21'],
  ])('reads the volume marker in %s', (name, title, seriesIndex) => {
    expect(parseBookDockFileName(name)).toMatchObject({ title, seriesName: 'Berserk', seriesIndex });
  });

  it('only rewrites the title for the French T and Tome markers', () => {
    expect(parseBookDockFileName('Batman #007.cbz').title).toBe('Batman #007');
    expect(parseBookDockFileName('Batman T7.cbz').title).toBe('Batman Tome 7');
  });

  describe('names that must not be truncated or given an author', () => {
    it.each(['Hello #1 Fan.epub', 'Mission v2 Impossible.epub'])('%s keeps its whole title and no volume', (name) => {
      expect(parseBookDockFileName(name)).toEqual({ title: name.replace('.epub', '') });
    });

    it('keeps the cleaned title of a version-like number', () => {
      expect(parseBookDockFileName('Dune v2.epub').title).toBe('Dune v2');
      expect(parseBookDockFileName('Windows v10.pdf').title).toBe('Windows v10');
    });

    it('does not read an edition note as the author outside comics', () => {
      expect(parseBookDockFileName('Dune (Unabridged).m4b').author).toBeUndefined();
      expect(parseBookDockFileName('Dune (Herbert) (1965) [EPUB].epub').author).toBeUndefined();
    });

    it("treats T as a French volume marker in any format: Fallout T4.epub searches 'Fallout Tome 4'", () => {
      expect(parseBookDockFileName('Fallout T4.epub')).toMatchObject({ title: 'Fallout Tome 4', seriesName: 'Fallout', seriesIndex: '4' });
    });
  });

  describe('author versus release group', () => {
    it('takes the first plain-words group when it comes before the year', () => {
      expect(parseBookDockFileName('Series T1 (Author Name) (2001) (Group).cbz').author).toBe('Author Name');
    });

    it('never takes a group after the year', () => {
      expect(parseBookDockFileName('Series T1 (2001) (Group).cbz').author).toBeUndefined();
    });

    it('takes a lone group when there is no year', () => {
      expect(parseBookDockFileName('Series T1 (Author).cbz').author).toBe('Author');
    });

    it('ignores groups with digits or symbols', () => {
      expect(parseBookDockFileName('Series T1 (PRiNTER-PapriKa+) (2001).cbz').author).toBeUndefined();
      expect(parseBookDockFileName('Series T1 (Digital 1920).cbz').author).toBeUndefined();
    });

    it('does not guess between several groups without a year', () => {
      expect(parseBookDockFileName('Series T1 (Author) (Group).cbz').author).toBeUndefined();
    });
  });

  it('returns the cleaned title without inventing a volume when there is no marker', () => {
    expect(parseBookDockFileName('Dune (Herbert) (1965) [EPUB].epub')).toEqual({ title: 'Dune', year: 1965 });
    expect(parseBookDockFileName('Saga.Volume.1.cbz')).toEqual({ title: 'Saga.Volume.1' });
  });

  it('does not treat a marker with no series before it as a volume', () => {
    expect(parseBookDockFileName('T21.cbz').title).toBe('T21');
    expect(parseBookDockFileName('#7 [Digital].cbz').title).toBe('#7');
  });

  it('falls back to the raw stem when only tags remain', () => {
    expect(parseBookDockFileName('[Digital-1920] (2007).cbz').title).toBe('[Digital-1920] (2007)');
  });

  it('handles empty and extensionless names', () => {
    expect(parseBookDockFileName('').title).toBe('');
    expect(parseBookDockFileName('   ').title).toBe('');
    expect(parseBookDockFileName('Berserk T21').title).toBe('Berserk Tome 21');
  });
});
