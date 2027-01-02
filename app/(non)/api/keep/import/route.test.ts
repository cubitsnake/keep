import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), findMany: vi.fn(), createKeeps: vi.fn(), createTags: vi.fn(), tagIdsByName: vi.fn(),
}));

vi.mock('@/auth', () => ({ auth: mocks.auth }));
vi.mock('@/lib/keep-tags', () => ({ tagIdsByName: mocks.tagIdsByName }));
vi.mock('@/prisma', () => ({
  prisma: {
    keep: { findMany: mocks.findMany, createManyAndReturn: mocks.createKeeps },
    keepTag: { createMany: mocks.createTags },
  },
}));

import { GET, POST } from './route';

const item = (fields = {}) => ({
  title: 'A', url: 'https://a.example/', description: '', isPublic: false, tags: ['react'], ...fields,
});
const send = (body: unknown) => POST(new Request('http://localhost/api/keep/import', {
  method: 'POST',
  body: typeof body === 'string' ? body : JSON.stringify(body),
}));
const savedTags = () => mocks.createTags.mock.calls[0][0].data;

describe('/api/keep/import', () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ user: { id: 'user-1' } });
    mocks.findMany.mockResolvedValue([]);
    mocks.createKeeps.mockImplementation(async ({ data }) => data.map(({ url }: { url: string }, i: number) => ({ id: 100 + i, url })));
    mocks.createTags.mockResolvedValue({});
    mocks.tagIdsByName.mockResolvedValue(new Map([['react', 1], ['css', 2]]));
  });

  it('adds new bookmarks for the signed-in user, with their date and hashtags', async () => {
    const response = await send({ items: [item({ createdAt: '2020-01-01T00:00:00.000Z' })] });

    expect(await response.json()).toEqual({ added: 1, merged: 0 });
    expect(mocks.createKeeps.mock.calls[0][0].data).toEqual([{
      userId: 'user-1', title: 'A', url: 'https://a.example/', description: '', image: '',
      isPublic: false, createdAt: new Date('2020-01-01'),
    }]);
    expect(savedTags()).toEqual([{ keepId: 100, userId: 'user-1', tagId: 1, isPublic: false }]);
  });

  it('only adds the missing hashtags to a bookmark that exists, however its address is spelled', async () => {
    mocks.findMany.mockResolvedValue([{ id: 7, url: 'https://a.example', tags: [{ tagId: 1 }] }]);

    const response = await send({ items: [item({ tags: ['react', 'css'] })] });

    expect(await response.json()).toEqual({ added: 0, merged: 1 });
    expect(mocks.findMany.mock.calls[0][0].where).toEqual({
      userId: 'user-1', url: { in: ['https://a.example/', 'https://a.example'] },
    });
    expect(mocks.createKeeps.mock.calls[0][0].data).toEqual([]);
    expect(savedTags()).toEqual([{ keepId: 7, userId: 'user-1', tagId: 2, isPublic: false }]);
  });

  it('never goes over the hashtag limit', async () => {
    mocks.findMany.mockResolvedValue([{
      id: 7, url: 'https://a.example/', tags: Array.from({ length: 20 }, (_, i) => ({ tagId: 50 + i })),
    }]);
    await send({ items: [item()] });

    expect(savedTags()).toEqual([]);
  });

  it('does not accept a date in the future', async () => {
    await send({ items: [item({ createdAt: '2999-01-01T00:00:00.000Z' })] });

    expect(mocks.createKeeps.mock.calls[0][0].data[0].createdAt.getTime()).toBeLessThanOrEqual(Date.now());
  });

  it.each([
    { items: [] },
    { items: [item({ url: 'javascript:alert(1)' })] },
    { items: [item({ userId: 'user-2' })] },
    { items: [item({ isPublic: undefined })] },
    { items: Array.from({ length: 201 }, () => item()) },
    'not json',
  ])('rejects an invalid batch (%#)', async (body) => {
    expect((await send(body)).status).toBe(400);
    expect(mocks.createKeeps).not.toHaveBeenCalled();
  });

  it('requires a session', async () => {
    mocks.auth.mockResolvedValue(null);

    expect([(await send({ items: [item()] })).status, (await GET()).status]).toEqual([401, 401]);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });
});
