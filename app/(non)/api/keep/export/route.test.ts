import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ auth: vi.fn(), findMany: vi.fn() }));

vi.mock('@/auth', () => ({ auth: mocks.auth }));
vi.mock('@/prisma', () => ({ prisma: { keep: { findMany: mocks.findMany } } }));

import { ownKeeps, taggedKeeps } from '@/lib/keep-export';
import { GET } from './route';

const get = (query = '') => GET(new NextRequest(`http://localhost/api/keep/export${query}`));

describe('GET /api/keep/export', () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ user: { id: 'user-1' } });
    mocks.findMany.mockResolvedValue([{
      title: null, url: 'https://example.com/', description: null,
      createdAt: new Date(0), isPublic: true, tags: [{ tag: { name: 'react' } }],
    }]);
  });

  it('downloads a file that is never cached', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-disposition')).toContain('attachment');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.text()).toContain('<DT><H3>react</H3>');
  });

  it('exports only the user\'s hashtags', async () => {
    await get();

    expect(mocks.findMany.mock.calls[0][0].select.tags.where).toEqual({ userId: 'user-1' });
  });

  it('leaves out other people\'s bookmarks when asked', async () => {
    await get();
    await get('?tagged=0');

    expect(mocks.findMany.mock.calls.map(([{ where }]) => where)).toEqual([
      { OR: [ownKeeps('user-1'), taggedKeeps('user-1')] },
      ownKeeps('user-1'),
    ]);
  });

  it('requires a session', async () => {
    mocks.auth.mockResolvedValue(null);

    expect((await get()).status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it('answers 500 on a database failure without leaking the detail', async () => {
    mocks.findMany.mockRejectedValue(new Error('deadlock detected'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('deadlock');
  });
});
