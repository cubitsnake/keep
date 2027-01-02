import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUnique: vi.fn(),
  upsert: vi.fn(),
  deleteMany: vi.fn(),
  count: vi.fn(),
}));

vi.mock('@/auth', () => ({ auth: mocks.auth }));
vi.mock('@/prisma', () => ({
  prisma: {
    keep: { findUnique: mocks.findUnique },
    reaction: { upsert: mocks.upsert, deleteMany: mocks.deleteMany, count: mocks.count },
  },
}));

import { PUT } from './route';

function react(body: unknown, id = '42') {
  return PUT(new Request(`http://localhost/api/keep/${id}/reaction`, {
    method: 'PUT',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }), { params: Promise.resolve({ id }) });
}

function expectNothingSaved() {
  expect(mocks.upsert).not.toHaveBeenCalled();
  expect(mocks.deleteMany).not.toHaveBeenCalled();
}

describe('PUT /api/keep/[id]/reaction', () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ user: { id: 'user-1' } });
    mocks.findUnique.mockResolvedValue({ userId: 'author-1' });
    mocks.upsert.mockResolvedValue({});
    mocks.deleteMany.mockResolvedValue({ count: 1 });
    mocks.count.mockResolvedValue(3);
  });

  it.each(['LIKE', 'DISLIKE'])('saves %s and answers with the number of likes only', async (type) => {
    const response = await react({ type });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ type, likes: 3 });
    expect(mocks.upsert).toHaveBeenCalledWith({
      where: { keepId_userId: { keepId: 42, userId: 'user-1' } },
      create: { keepId: 42, userId: 'user-1', type },
      update: { type },
    });
    expect(mocks.count).toHaveBeenCalledWith({ where: { keepId: 42, type: 'LIKE' } });
  });

  it('removes only the reaction of the signed-in user', async () => {
    const response = await react({ type: null });

    expect(await response.json()).toEqual({ type: null, likes: 3 });
    expect(mocks.deleteMany).toHaveBeenCalledWith({ where: { keepId: 42, userId: 'user-1' } });
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it('requires a session', async () => {
    mocks.auth.mockResolvedValue(null);

    expect((await react({ type: 'LIKE' })).status).toBe(401);
    expectNothingSaved();
  });

  it('refuses a reaction to your own bookmark', async () => {
    mocks.findUnique.mockResolvedValue({ userId: 'user-1' });

    expect((await react({ type: 'LIKE' })).status).toBe(403);
    expectNothingSaved();
  });

  it.each([{}, { type: 'HATE' }, { type: 'LIKE', userId: 'user-2' }, 'not json'])(
    'rejects the invalid body %j',
    async (body) => {
      expect((await react(body)).status).toBe(400);
      expectNothingSaved();
    },
  );

  it('looks only among the bookmarks the user can see', async () => {
    await react({ type: 'LIKE' });

    expect(mocks.findUnique.mock.calls[0][0].where).toEqual({
      id: 42,
      OR: [{ isPublic: true, hiddenAt: null }, { userId: 'user-1' }],
    });
  });

  it('answers 404 for an invalid ID or a missing bookmark', async () => {
    expect((await react({ type: 'LIKE' }, 'abc')).status).toBe(404);
    mocks.findUnique.mockResolvedValue(null);
    expect((await react({ type: 'LIKE' })).status).toBe(404);
    expectNothingSaved();
  });

  it('answers 404 when the bookmark is deleted meanwhile', async () => {
    mocks.upsert.mockRejectedValue(Object.assign(new Error('Foreign key'), { code: 'P2003' }));

    expect((await react({ type: 'LIKE' })).status).toBe(404);
  });

  it('answers 500 on a database failure without leaking the detail', async () => {
    mocks.upsert.mockRejectedValue(new Error('deadlock detected'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await react({ type: 'LIKE' });

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('deadlock');
  });
});
