import { describe, expect, it } from 'vitest';

import { TRIGGER_SIGN_IN_PATH, isKeepNewCallback, sharedUrl, signInPath } from './keep-new';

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

describe('isKeepNewCallback', () => {
  it('recognizes where the sign-in paths return to', () => {
    for (const path of [TRIGGER_SIGN_IN_PATH, signInPath(''), signInPath('https://example.com/?a=1')]) {
      const callback = new URL(path, 'http://localhost').searchParams.get('callbackUrl');
      expect(isKeepNewCallback(callback)).toBe(true);
    }
  });

  it.each([undefined, '', '/', '/keep/newer', 'https://example.com/keep/new', ['/keep/new']])('ignores %j', (value) => {
    expect(isKeepNewCallback(value)).toBe(false);
  });
});
