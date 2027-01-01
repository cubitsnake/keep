import { describe, expect, it } from 'vitest';
import { cssUrl } from './css-url';

describe('cssUrl', () => {
  it('quotes the address', () => {
    expect(cssUrl('https://example.com/a(1).png?x=1;y=2')).toBe('url("https://example.com/a(1).png?x=1;y=2")');
  });

  it('falls back when there is no address', () => {
    expect(cssUrl(null, '/pfimg.svg')).toBe('url("/pfimg.svg")');
    expect(cssUrl('', '/pfimg.svg')).toBe('url("/pfimg.svg")');
    expect(cssUrl(undefined)).toBe('none');
  });

  it.each([
    'https://x.co/a.png);position:fixed;inset:0;x:(',
    'https://x.co/a.png");position:fixed;inset:0;x:("',
    'https://x.co/a.png\\");position:fixed;inset:0;x:("',
    'https://x.co/a.png\n");position:fixed;inset:0;x:("',
  ])('keeps the whole address inside one quoted string: %j', (value) => {
    // No quote, backslash or line break is left to end the string early.
    expect(cssUrl(value)).toMatch(/^url\("[^"\\\u0000-\u001f]*"\)$/);
  });
});
