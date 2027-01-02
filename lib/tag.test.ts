import { describe, expect, it } from 'vitest';
import { isTag, normalizeTag, readTagParam, saveTagsSchema } from './tag';
import { addTypedTags, tagDraft } from './tag-draft';

describe('normalizeTag', () => {
  it.each([
    ['#React', 'react'],
    ['  ##Web  Dev ', 'web-dev'],
    ['개발'.normalize('NFD'), '개발'],
    ['#', ''],
  ])('turns %j into %j', (raw, name) => {
    expect(normalizeTag(raw)).toBe(name);
  });
});

describe('isTag', () => {
  it.each(['react', '개발', 'c_1', 'web-dev', 'café', 'हिन्दी', '가'.repeat(30)])('accepts %s', (name) => {
    expect(isTag(name)).toBe(true);
  });

  it.each(['', '-', '__', 'a b', 'c++', 'a/b', '<b>', '🛸', 'a'.repeat(31)])('rejects %j', (name) => {
    expect(isTag(name)).toBe(false);
  });
});

describe('readTagParam', () => {
  it('normalizes the value, and ignores one that is not a hashtag', () => {
    expect(readTagParam('#React')).toBe('react');
    expect(readTagParam(['a', 'b'])).toBe('a');
    expect(readTagParam('a/b')).toBe('');
    expect(readTagParam()).toBe('');
  });
});

describe('saveTagsSchema', () => {
  it('normalizes and removes duplicates', () => {
    expect(saveTagsSchema.parse({ tags: ['#React', 'react', 'UI'] })).toEqual({ tags: ['react', 'ui'] });
  });

  it('rejects an invalid or excessive list', () => {
    expect(saveTagsSchema.safeParse({ tags: ['a/b'] }).success).toBe(false);
    expect(saveTagsSchema.safeParse({ tags: Array.from({ length: 21 }, (_, i) => `t${i}`) }).success).toBe(false);
    expect(saveTagsSchema.safeParse({}).success).toBe(false);
  });
});

describe('addTypedTags', () => {
  it('adds several at once and skips the ones already there', () => {
    expect(addTypedTags({ ...tagDraft(['react']), text: 'React, #UI,, css' }))
      .toEqual({ tags: ['react', 'ui', 'css'], text: '', error: '' });
  });

  it('keeps what it cannot add, with an error', () => {
    const draft = addTypedTags({ ...tagDraft(), text: 'ok, c++' });
    expect(draft).toMatchObject({ tags: ['ok'], text: 'c++' });
    expect(draft.error).toContain('letters');
  });

  it('stops at the limit', () => {
    const tags = Array.from({ length: 19 }, (_, i) => `t${i}`);
    const draft = addTypedTags({ ...tagDraft(tags), text: 'a, b' });
    expect(draft.tags).toHaveLength(20);
    expect(draft).toMatchObject({ text: 'b', error: 'You can add up to 20 hashtags.' });
  });
});
