import { z } from 'zod';

export const httpUrl = z.string().trim().url('Enter a valid URL.').max(2048).refine((value) => {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}, 'Enter a URL that starts with http:// or https://.');
