import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ auth: vi.fn(), findUnique: vi.fn(), replaceTags: vi.fn() }));

vi.mock('@/auth', () => ({ auth: mocks.auth }));
vi.mock('@/lib/keep-tags', () => ({ replaceTags: mocks.replaceTags }));
vi.mock('@/prisma', () => ({ prisma: { keep: { findUnique: mocks.findUnique } } }));

import { PUT } from './route';

function save(body: unknown, id = '42') {
  return PUT(new Request(`http://localhost/api/keep/${id}/tags`, {
    method: 'PUT',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }), { params: Promise.resolve({ id }) });
}

describe('PUT /api/keep/[id]/tags', () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ user: { id: 'user-1' } });
    mocks.findUnique.mockResolvedValue({ userId: 'user-1' });
    mocks.replaceTags.mockResolvedValue(undefined);
  });

  it.each([[undefined, true], [true, true], [false, false]])(
    'saves the author\'s hashtags with isPublic %s as %s',
    async (isPublic, saved) => {
      expect((await save({ tags: ['#React'], isPublic })).status).toBe(200);
      expect(mocks.replaceTags).toHaveBeenCalledWith({
        keepId: 42, userId: 'user-1', names: ['react'], isPublic: saved,
      });
    },
  );

  it.each([undefined, false])('keeps hashtags on someone else\'s bookmark private (%s)', async (isPublic) => {
    mocks.findUnique.mockResolvedValue({ userId: 'author-1' });

    expect((await save({ tags: ['react'], isPublic })).status).toBe(200);
    expect(mocks.replaceTags).toHaveBeenCalledWith(expect.objectContaining({ userId: 'user-1', isPublic: false }));
  });

  it('refuses public hashtags on someone else\'s bookmark', async () => {
    mocks.findUnique.mockResolvedValue({ userId: 'author-1' });

    expect((await save({ tags: ['react'], isPublic: true })).status).toBe(400);
    expect(mocks.replaceTags).not.toHaveBeenCalled();
  });

  it('requires a session', async () => {
    mocks.auth.mockResolvedValue(null);

    expect((await save({ tags: [] })).status).toBe(401);
  });

  it.each([{}, { tags: ['a/b'] }, { tags: 'react' }, { tags: [], userId: 'user-2' }, 'not json'])(
    'rejects the invalid body %j',
    async (body) => {
      expect((await save(body)).status).toBe(400);
      expect(mocks.replaceTags).not.toHaveBeenCalled();
    },
  );

  it('answers 404 for an invalid ID, and for a bookmark the user can\'t see', async () => {
    expect((await save({ tags: [] }, 'abc')).status).toBe(404);
    mocks.findUnique.mockResolvedValue(null);
    expect((await save({ tags: [] })).status).toBe(404);
    expect(mocks.findUnique.mock.calls[0][0].where).toEqual({
      id: 42,
      OR: [{ isPublic: true, hiddenAt: null }, { userId: 'user-1' }],
    });
    expect(mocks.replaceTags).not.toHaveBeenCalled();
  });
});
