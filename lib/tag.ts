import { z } from 'zod';

export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 30;

// One spelling per hashtag. NFC matters for Korean: macOS often hands over
// decomposed letters, which look the same but don't match.
export function normalizeTag(raw: string) {
  return raw.trim().replace(/^#+/, '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, '-');
}

export function isTag(name: string) {
  return /^[\p{L}\p{M}\p{N}_-]+$/u.test(name)
    && /[\p{L}\p{N}]/u.test(name)
    && [...name].length <= MAX_TAG_LENGTH;
}

// Reads `?tag=` from a page address. Returns '' when it can't be a hashtag.
export function readTagParam(value?: string | string[]) {
  const name = normalizeTag((Array.isArray(value) ? value[0] : value) ?? '');
  return isTag(name) ? name : '';
}

export const tagNamesSchema = z.array(z.string().max(200).transform(normalizeTag).refine(isTag))
  .max(MAX_TAGS)
  .transform((names) => [...new Set(names)]);

// The full list to end up with. An empty one removes every hashtag.
export const saveTagsSchema = z.object({
  tags: tagNamesSchema,
  isPublic: z.boolean().optional(),
}).strict();
