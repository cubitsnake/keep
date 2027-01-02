import { z } from 'zod';
import { httpUrl } from '@/lib/http-url';
import { tagNamesSchema } from '@/lib/tag';

// Shared by the API and the edit form, so the form rejects what the API would.
export const keepSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(300),
  description: z.string().trim().max(5000),
  url: httpUrl,
  image: z.union([httpUrl, z.literal('')], 'Invalid image URL.'),
  isPublic: z.boolean(),
});

export const createKeepSchema = keepSchema.extend({
  description: keepSchema.shape.description.optional().default(''),
  image: keepSchema.shape.image.optional().default(''),
  isPublic: keepSchema.shape.isPublic.optional().default(true),
  tags: tagNamesSchema.optional().default([]),
  tagsPublic: z.boolean().optional().default(true),
}).strict();

// Every field is required: an omitted one must not silently blank the stored value.
export const updateKeepSchema = keepSchema.extend({
  id: z.number().int().positive(),
}).strict();

export const deleteKeepSchema = z.object({
  id: z.number().int().positive(),
}).strict();

export type KeepValues = z.infer<typeof keepSchema>;
