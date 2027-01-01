import { z } from 'zod';

export const httpUrl = z.string().trim().url('Invalid URL.').max(2048).refine((value) => {
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}, 'Only HTTP and HTTPS URLs are allowed.');
