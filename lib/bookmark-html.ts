export type ExportedBookmark = {
  title: string;
  url: string;
  description: string;
  createdAt: Date;
  isPublic: boolean;
  tags: string[];
};

// Chrome reads the file line by line and only knows these five entities.
const ENTITIES: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;',
};

function escapeLine(text: string) {
  return text.replace(/\s+/g, ' ').trim().replace(/[&<>"']/g, (character) => ENTITIES[character]);
}

// Chrome takes a backslash before a quote as an escaped quote.
const escapeUrl = (url: string) => escapeLine(url.replaceAll('\\', '%5C'));

// Writes the Netscape bookmark format that browsers import. Chrome only reads the
// folders, addresses, titles and dates, so each hashtag becomes a folder, and a
// bookmark is repeated in every one of its folders. TAGS, PRIVATE and the
// description are for importing the file back into KEEP.
export function toBookmarkHtml(bookmarks: ExportedBookmark[]) {
  const untagged: string[] = [];
  const folders = new Map<string, string[]>();

  for (const { title, url, description, createdAt, isPublic, tags } of bookmarks) {
    const attributes = [
      `HREF="${escapeUrl(url)}"`,
      `ADD_DATE="${Math.floor(createdAt.getTime() / 1000)}"`,
      ...(tags.length ? [`TAGS="${escapeLine(tags.join(','))}"`] : []),
      ...(isPublic ? [] : ['PRIVATE="1"']),
    ];
    const lines = [`<DT><A ${attributes.join(' ')}>${escapeLine(title || url)}</A>`];
    if (description.trim()) lines.push(`<DD>${escapeLine(description)}`);

    if (!tags.length) untagged.push(...lines);
    for (const tag of tags) {
      const folder = folders.get(tag);
      if (folder) folder.push(...lines);
      else folders.set(tag, [...lines]);
    }
  }

  const names = [...folders.keys()].sort((a, b) => a.localeCompare(b));
  return [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>Bookmarks</TITLE>',
    '<H1>Bookmarks</H1>',
    '<DL><p>',
    '<DT><H3>KEEP</H3>',
    '<DL><p>',
    ...names.flatMap((name) => [
      `<DT><H3>${escapeLine(name)}</H3>`,
      '<DL><p>',
      ...folders.get(name)!,
      '</DL><p>',
    ]),
    ...untagged,
    '</DL><p>',
    '</DL><p>',
    '',
  ].join('\n');
}
