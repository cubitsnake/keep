import { z } from 'zod';
import { httpUrl } from '@/lib/http-url';

const RESERVED_USERNAMES = [
  'admin', 'administrator',
  'app', 'cms', 'auth', 'api', 'settings',
  'profile', 'system', 'operator', 'manager',
  'keep',
];

// Shared by the API and the settings forms, so a form rejects what the API would.
export const profileSchema = z.object({
  nick: z.string().trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(50, 'Name must be no more than 50 characters.'),
  bio: z.string().trim().max(1000, 'Bio must be no more than 1000 characters.'),
  url: z.union([httpUrl, z.literal('')], 'Enter an address starting with http:// or https://.'),
  photo: z.union([httpUrl, z.literal('')], 'Enter an address starting with http:// or https://.'),
}).strict();

export const usernamePattern = /^[A-Za-z0-9][A-Za-z0-9-]{2,19}$/;

// An empty username removes the public profile.
export const usernameSchema = z.object({
  username: z.string().trim()
    .refine((value) => value === '' || usernamePattern.test(value), {
      message: 'Use 3 to 20 letters, numbers or hyphens, and do not start with a hyphen.',
    })
    .refine((value) => !RESERVED_USERNAMES.includes(value.toLowerCase()), {
      message: 'This username is not available.',
    }),
}).strict();

export type ProfileValues = z.infer<typeof profileSchema>;
export type UsernameValues = z.infer<typeof usernameSchema>;
