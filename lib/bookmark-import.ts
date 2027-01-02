import { httpUrl } from '@/lib/http-url';
import { urlKey, type ImportedKeep } from '@/lib/import-schema';
import { MAX_TAGS, MAX_TAG_LENGTH, isTag, normalizeTag } from '@/lib/tag';

export type FileBookmark = {
  url: string;
  title: string;
  description: string;
  createdAt?: string;
  isPrivate: boolean;
  tags: string[];
  // The names of the folders around it, outermost first.
  folder: string[];
};

// A folder can be called anything, so drop what a hashtag can't have.
export function folderTag(name: string) {
  const tag = [...normalizeTag(name).replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-').replace(/-{2,}/g, '-')]
    .slice(0, MAX_TAG_LENGTH).join('').replace(/^-+|-+$/g, '');
  return isTag(tag) ? tag : '';
}

// The folders that say something about a bookmark. Exporting puts everything in a
// KEEP folder, and importing that into a browser can put more folders around it.
export function meaningfulFolders(folder: string[]) {
  return folder.slice(folder.lastIndexOf('KEEP') + 1);
}

// Cuts text to a length in UTF-16 units, without leaving half an emoji.
function cut(text: string, length: number) {
  return text.slice(0, length).replace(/[\uD800-\uDBFF]$/, '');
}

const oneLine = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

function readDate(seconds: string | null) {
  const time = Number(seconds) * 1000;
  return time > 0 && time <= Date.now() ? new Date(time).toISOString() : undefined;
}

// Reads the bookmark file that browsers export. Nothing in it is run or loaded:
// a parsed document is inert. `skipped` counts entries that aren't web addresses.
export function readBookmarkFile(html: string) {
  const bookmarks: FileBookmark[] = [];
  let skipped = 0;
  // The folder heading that the next list belongs to. Null for the browser's own
  // folders, such as the bookmarks bar, whose names say nothing.
  let heading: string | null = null;
  // The bookmark that a description right after it belongs to.
  let latest: FileBookmark | null = null;

  function visit(parent: Element, folder: string[]) {
    for (const element of parent.children) {
      switch (element.tagName) {
        case 'H3': {
          const isBuiltIn = element.getAttribute('personal_toolbar_folder') === 'true'
            || element.getAttribute('unfiled_bookmarks_folder') === 'true';
          heading = isBuiltIn ? null : oneLine(element.textContent);
          latest = null;
          break;
        }
        case 'DL': {
          const inner = heading ? [...folder, heading] : folder;
          heading = null;
          latest = null;
          visit(element, inner);
          latest = null;
          break;
        }
        case 'A': {
          latest = null;
          const url = httpUrl.safeParse(element.getAttribute('href'));
          if (!url.success) {
            skipped += 1;
            break;
          }
          latest = {
            url: url.data,
            title: cut(oneLine(element.textContent), 300).trim() || new URL(url.data).hostname,
            description: '',
            createdAt: readDate(element.getAttribute('add_date')),
            isPrivate: element.getAttribute('private') === '1',
            tags: (element.getAttribute('tags') ?? '').split(',').map(folderTag).filter(Boolean),
            folder,
          };
          bookmarks.push(latest);
          break;
        }
        case 'DD': {
          const text = [...element.childNodes]
            .filter(({ nodeType }) => nodeType === Node.TEXT_NODE)
            .map(({ textContent }) => textContent).join(' ');
          if (latest) latest.description = cut(oneLine(text), 5000).trim();
          visit(element, folder);
          break;
        }
        default:
          visit(element, folder);
      }
    }
  }

  visit(new DOMParser().parseFromString(html, 'text/html').body, []);
  return { bookmarks, skipped };
}

// Turns the chosen bookmarks into what to save, one for each address. A bookmark
// that the file marks as private stays private whatever was chosen.
export function toImportedKeeps(
  bookmarks: FileBookmark[],
  { foldersAsTags, isPublic }: { foldersAsTags: boolean; isPublic: boolean },
) {
  const keeps = new Map<string, ImportedKeep>();
  for (const { folder, isPrivate, tags, ...bookmark } of bookmarks) {
    const key = urlKey(bookmark.url);
    const keep = keeps.get(key) ?? { ...bookmark, isPublic, tags: [] };
    const folderTags = foldersAsTags ? meaningfulFolders(folder).map(folderTag).filter(Boolean) : [];
    keeps.set(key, {
      ...keep,
      description: keep.description || bookmark.description,
      isPublic: keep.isPublic && !isPrivate,
      tags: [...new Set([...keep.tags, ...tags, ...folderTags])].slice(0, MAX_TAGS),
    });
  }
  return [...keeps.values()];
}
