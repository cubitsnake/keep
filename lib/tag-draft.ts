import { MAX_TAG_LENGTH, MAX_TAGS, isTag, normalizeTag } from '@/lib/tag';

// A hashtag field being edited: what was added, and what is still being typed.
export type TagDraft = { tags: string[], text: string, error: string };

export function tagDraft(tags: string[] = []): TagDraft {
  return { tags, text: '', error: '' };
}

// Adds the typed text to the hashtags. Whatever can't be added stays as text, with
// an error. Forms also call this on submit, so a hashtag without Enter isn't lost.
export function addTypedTags({ tags, text }: TagDraft): TagDraft {
  const names = [...new Set(text.split(',').map(normalizeTag).filter(Boolean))];
  const invalid = names.filter((name) => !isTag(name));
  const fresh = names.filter((name) => isTag(name) && !tags.includes(name));
  const room = Math.max(0, MAX_TAGS - tags.length);
  const excess = fresh.slice(room);

  let error = '';
  if (invalid.length) error = `Use letters, numbers, - and _, up to ${MAX_TAG_LENGTH} characters.`;
  else if (excess.length) error = `You can add up to ${MAX_TAGS} hashtags.`;

  return {
    tags: [...tags, ...fresh.slice(0, room)],
    text: [...invalid, ...excess].join(', '),
    error,
  };
}
