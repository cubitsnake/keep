// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { toBookmarkHtml, type ExportedBookmark } from './bookmark-html';

const bookmark = (fields: Partial<ExportedBookmark>): ExportedBookmark => ({
  title: 'Title',
  url: 'https://example.com/',
  description: '',
  createdAt: new Date('2026-01-02T00:00:00.900Z'),
  isPublic: true,
  tags: [],
  ...fields,
});

// Reads a file the way Chrome does: line by line, with these five entities. See
// components/user_data_importer/content/content_bookmark_parser_utils.cc there.
function readLikeChrome(html: string) {
  const unescape = (text: string) => text
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
    .replaceAll('&#39;', '\'').replaceAll('&amp;', '&');
  const path: string[] = [];
  const found: { path: string; title: string; url: string }[] = [];
  let folder = '';
  for (const raw of html.split('\n')) {
    const line = raw.trim().replace(/^<DT>/i, '').trimStart();
    if (line.startsWith('<H3')) folder = unescape(line.slice(line.indexOf('>') + 1, line.indexOf('</H3>')));
    else if (line.startsWith('<DL>')) path.push(folder);
    else if (line.startsWith('</DL>')) path.pop();
    else if (line.startsWith('<A')) {
      const end = line.indexOf('</A>');
      const tagEnd = line.lastIndexOf('>', end) + 1;
      const href = /HREF="((?:[^"\\]|\\.)*)"/.exec(line.slice(2, tagEnd - 1))!;
      found.push({ path: path.slice(1).join('/'), title: unescape(line.slice(tagEnd, end)), url: unescape(href[1]) });
    }
  }
  expect(path).toEqual([]);
  return found;
}

describe('toBookmarkHtml', () => {
  it('puts a bookmark in the folder of each hashtag, and the rest under KEEP', () => {
    const html = toBookmarkHtml([
      bookmark({ title: 'Both', tags: ['react', '개발'] }),
      bookmark({ title: 'One', tags: ['react'] }),
      bookmark({ title: 'None' }),
    ]);

    expect(readLikeChrome(html).map(({ path, title }) => `${path}: ${title}`).sort()).toEqual([
      'KEEP/react: Both', 'KEEP/react: One', 'KEEP/개발: Both', 'KEEP: None',
    ].sort());
  });

  it('survives markup, quotes, line breaks and backslashes', () => {
    const title = `</A><DL> "it's" & &lt; <b>`;
    const html = toBookmarkHtml([bookmark({
      title: title.replace(' ', '\r\n'),
      url: 'https://example.com/?a="1"&copy=2&q=\\',
      description: 'line\n</DL>\n<DT><A HREF="https://evil.example/">x</A>',
    })]);

    expect(readLikeChrome(html)).toEqual([
      { path: 'KEEP', title, url: 'https://example.com/?a="1"&copy=2&q=%5C' },
    ]);
    const links = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a');
    expect([...links].map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      [title, 'https://example.com/?a="1"&copy=2&q=%5C'],
    ]);
  });

  it('writes the date in seconds, and what only KEEP reads', () => {
    const html = toBookmarkHtml([bookmark({ tags: ['a', 'b'], isPublic: false, description: 'Why & how' })]);

    expect(html).toContain('ADD_DATE="1767312000" TAGS="a,b" PRIVATE="1">Title</A>\n<DD>Why &amp; how\n');
    expect(toBookmarkHtml([bookmark({})])).not.toMatch(/TAGS|PRIVATE|<DD>/);
  });

  it('falls back to the address when there is no title, and can be empty', () => {
    expect(readLikeChrome(toBookmarkHtml([bookmark({ title: '' })]))[0].title).toBe('https://example.com/');
    expect(readLikeChrome(toBookmarkHtml([]))).toEqual([]);
  });
});
