import { z } from 'zod';

const httpUrl = z.string().trim().url('Invalid URL.').max(2048).refine((value) => {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}, 'Only HTTP and HTTPS URLs are allowed.');

// Shared by the API and the edit form, so the form rejects what the API would.
export const keepSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(300),
  description: z.string().trim().max(5000),
  url: httpUrl,
  image: z.union([httpUrl, z.literal('')], 'Invalid image URL.'),
});

export const createKeepSchema = keepSchema.extend({
  description: keepSchema.shape.description.optional().default(''),
  image: keepSchema.shape.image.optional().default(''),
}).strict();

// Every field is required: an omitted one must not silently blank the stored value.
export const updateKeepSchema = keepSchema.extend({
  id: z.number().int().positive(),
}).strict();

export const deleteKeepSchema = z.object({
  id: z.number().int().positive(),
}).strict();

export type KeepValues = z.infer<typeof keepSchema>;
