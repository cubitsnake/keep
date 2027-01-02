import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ requireAdmin: vi.fn(), count: vi.fn(), findMany: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));
vi.mock('@/lib/admin', () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock('@/prisma', () => ({ prisma: { keep: { count: mocks.count, findMany: mocks.findMany } } }));

import AdminKeeps from './page';

const open = (search: Awaited<Parameters<typeof AdminKeeps>[0]['searchParams']>) => AdminKeeps({ searchParams: Promise.resolve(search) });

describe('admin bookmark list', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.count.mockResolvedValue(25);
    mocks.findMany.mockResolvedValue([]);
  });

  it('reads nothing for anyone but an admin', async () => {
    mocks.requireAdmin.mockRejectedValueOnce(new Error('redirect'));

    await expect(open({})).rejects.toThrow('redirect');
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it.each([{}, { query: 'secret' }, { show: 'hidden' }, { query: ['a', 'b'], show: 'private' }])(
    'never lists or searches private bookmarks (%j)',
    async (search) => {
      await open(search);

      const { where } = mocks.findMany.mock.calls[0][0];
      expect(where.isPublic).toBe(true);
      expect(mocks.count.mock.calls.map(([args]) => args)).toEqual([{ where }, { where: { isPublic: false } }]);
    },
  );

  it('falls back to the last page', async () => {
    await open({ page: '9' });
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, take: 20 }));
  });
});
