import { describe, expect, it } from 'vitest';

import { sharedUrl, signInPath } from './keep-new';

describe('sharedUrl', () => {
  it.each([
    [{}, ''],
    [{ url: ' https://example.com ' }, 'https://example.com'],
    [{ url: ['https://a.example', 'https://b.example'] }, 'https://a.example'],
  ])('reads %o', async (params, expected) => {
    expect(await sharedUrl(Promise.resolve(params))).toBe(expected);
  });
});

describe('signInPath', () => {
  const callbackOf = (path: string) => new URL(path, 'http://localhost').searchParams.get('callbackUrl');

  it('returns to the form', () => {
    expect(callbackOf(signInPath(''))).toBe('/keep/new');
  });

  it('keeps a shared URL with its own query string intact', () => {
    const url = 'https://example.com/?a=1&b=2#top';
    const callback = new URL(callbackOf(signInPath(url))!, 'http://localhost');

    expect(callback.pathname).toBe('/keep/new');
    expect(callback.searchParams.get('url')).toBe(url);
  });
});
