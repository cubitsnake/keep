import { z } from 'zod';
import { keepSchema } from '@/lib/keep-schema';
import { tagNamesSchema } from '@/lib/tag';

export const IMPORT_BATCH = 200;
export const MAX_IMPORT = 5000;

// The address as browsers compare it, so that `https://a.com` is `https://a.com/`.
// Only for addresses that the schema accepts.
export function urlKey(url: string) {
  return new URL(url).href;
}

// The spellings under which an address may have been saved.
export function urlSpellings(url: string) {
  const key = urlKey(url);
  const { pathname, search, hash } = new URL(url);
  const isBare = pathname === '/' && !search && !hash;
  return [...new Set([url, key, ...(isBare ? [key.slice(0, -1)] : [])])];
}

const importedKeepSchema = keepSchema.omit({ image: true }).extend({
  // When the browser saved it. Missing when the file doesn't say.
  createdAt: z.iso.datetime().transform((value) => new Date(value)).optional(),
  tags: tagNamesSchema,
}).strict();

export const importSchema = z.object({
  items: z.array(importedKeepSchema).min(1).max(IMPORT_BATCH),
}).strict();

export type ImportedKeep = z.input<typeof importedKeepSchema>;
