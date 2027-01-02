// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toBookmarkHtml } from './bookmark-html';
import { folderTag, readBookmarkFile, toImportedKeeps } from './bookmark-import';
import { importSchema, urlSpellings } from './import-schema';

// What Chrome writes, with its own folders, nesting and indentation.
const chromeFile = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file. -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 ADD_DATE="1700000000" LAST_MODIFIED="1700000001" PERSONAL_TOOLBAR_FOLDER="true">북마크바</H3>
    <DL><p>
        <DT><A HREF="https://a.example/" ADD_DATE="1700000000" ICON="data:image/png;base64,AAAA">On the bar</A>
        <DT><H3 ADD_DATE="1700000000">개발 자료</H3>
        <DL><p>
            <DT><A HREF="https://b.example/?x=1&copy=2" ADD_DATE="1700000000">B &amp; &lt;b&gt;</A>
            <DT><H3>C/C++</H3>
            <DL><p>
                <DT><A HREF="https://c.example/" ADD_DATE="0"></A>
            </DL><p>
            <DT><A HREF="https://a.example" ADD_DATE="1700000000">Again</A>
        </DL><p>
        <DT><H3>Empty</H3>
        <DL><p>
        </DL><p>
        <DT><A HREF="javascript:alert(1)">Bookmarklet</A>
    </DL><p>
    <DT><A HREF="chrome://settings/">Settings</A>
    <DT><A HREF="https://d.example/">Other</A>
</DL><p>
`;

const choose = { foldersAsTags: true, isPublic: false };

describe('readBookmarkFile', () => {
  it('reads the folders, titles and dates of a Chrome file', () => {
    const { bookmarks, skipped } = readBookmarkFile(chromeFile);

    expect(bookmarks.map(({ url, title, folder }) => [folder.join(' > '), url, title])).toEqual([
      ['', 'https://a.example/', 'On the bar'],
      ['개발 자료', 'https://b.example/?x=1&copy=2', 'B & <b>'],
      ['개발 자료 > C/C++', 'https://c.example/', 'c.example'],
      ['개발 자료', 'https://a.example', 'Again'],
      ['', 'https://d.example/', 'Other'],
    ]);
    expect(bookmarks.map(({ createdAt }) => createdAt)).toEqual([
      '2023-11-14T22:13:20.000Z', '2023-11-14T22:13:20.000Z', undefined, '2023-11-14T22:13:20.000Z', undefined,
    ]);
    expect(skipped).toBe(2);
  });

  it('reads Firefox descriptions, including one on a folder', () => {
    const { bookmarks } = readBookmarkFile(`<DL><p>
      <DT><H3>News</H3><DD>About the folder
      <DL><p><DT><A HREF="https://n.example/" TAGS="One,two words">N</A><DD>About the page
      <DT><A HREF="https://m.example/">M</A></DL><p>
      <DT><H3 UNFILED_BOOKMARKS_FOLDER="true">Other Bookmarks</H3>
      <DL><p><DT><A HREF="https://o.example/">O</A></DL><p></DL>`);

    expect(bookmarks.map(({ folder, description, tags }) => [folder, description, tags])).toEqual([
      [['News'], 'About the page', ['one', 'two-words']],
      [['News'], '', []],
      [[], '', []],
    ]);
  });

  it('finds nothing in other files', () => {
    expect(readBookmarkFile('{"not": "html"}')).toEqual({ bookmarks: [], skipped: 0 });
  });
});

describe('folderTag', () => {
  it.each([
    ['개발 자료', '개발-자료'], ['C/C++', 'c-c'], ['R&D', 'r-d'], ['📚 Books!', 'books'], ['🛸', ''], ['a'.repeat(40), 'a'.repeat(30)],
  ])('turns %j into %j', (name, tag) => {
    expect(folderTag(name)).toBe(tag);
  });
});

describe('toImportedKeeps', () => {
  it('merges an address that is in several folders', () => {
    const keeps = toImportedKeeps(readBookmarkFile(chromeFile).bookmarks, choose);

    expect(keeps.map(({ url, title, tags }) => [url, title, tags])).toEqual([
      ['https://a.example/', 'On the bar', ['개발-자료']],
      ['https://b.example/?x=1&copy=2', 'B & <b>', ['개발-자료']],
      ['https://c.example/', 'c.example', ['개발-자료', 'c-c']],
      ['https://d.example/', 'Other', []],
    ]);
    expect(importSchema.safeParse({ items: keeps }).success).toBe(true);
  });

  it('can ignore the folders', () => {
    const keeps = toImportedKeeps(readBookmarkFile(chromeFile).bookmarks, { ...choose, foldersAsTags: false });
    expect(keeps.flatMap(({ tags }) => tags)).toEqual([]);
  });

  it('brings back what KEEP exported, and never publishes a private bookmark', () => {
    const exported = [
      { title: 'A "quoted" one', url: 'https://a.example/', description: 'Two\nlines', createdAt: new Date('2026-01-02'), isPublic: true, tags: ['react', '개발'] },
      { title: 'Secret', url: 'https://b.example/', description: '', createdAt: new Date('2026-01-03'), isPublic: false, tags: [] },
    ];
    const keeps = toImportedKeeps(readBookmarkFile(toBookmarkHtml(exported)).bookmarks, { ...choose, isPublic: true });

    expect(keeps).toEqual([
      { ...exported[0], description: 'Two lines', createdAt: '2026-01-02T00:00:00.000Z', tags: expect.arrayContaining(['react', '개발']) },
      { ...exported[1], createdAt: '2026-01-03T00:00:00.000Z' },
    ]);
    expect(keeps[0].tags).toHaveLength(2);
  });

  it('keeps the hashtags of a file that went through Chrome', () => {
    const { bookmarks } = readBookmarkFile(`<DL><p><DT><H3 PERSONAL_TOOLBAR_FOLDER="true">Bar</H3><DL><p>
      <DT><H3>Imported</H3><DL><p><DT><H3>KEEP</H3><DL><p>
        <DT><H3>react</H3><DL><p><DT><A HREF="https://a.example/">A</A></DL><p>
        <DT><H3>개발</H3><DL><p><DT><A HREF="https://a.example/">A</A></DL><p>
      </DL><p></DL><p></DL><p></DL>`);

    expect(toImportedKeeps(bookmarks, choose)).toMatchObject([{ tags: ['react', '개발'] }]);
  });
});

describe('urlSpellings', () => {
  it('covers an address with and without its final slash', () => {
    expect(urlSpellings('https://A.example')).toEqual(['https://A.example', 'https://a.example/', 'https://a.example']);
    expect(urlSpellings('https://a.example/x')).toEqual(['https://a.example/x']);
  });
});
