import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), redirect: vi.fn(), updateReports: vi.fn(), updateKeep: vi.fn(), deleteKeep: vi.fn(), transaction: vi.fn(),
}));

vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/auth', () => ({ auth: mocks.auth }));
vi.mock('@/prisma', () => ({
  prisma: {
    report: { updateMany: mocks.updateReports },
    keep: { update: mocks.updateKeep, delete: mocks.deleteKeep },
    $transaction: mocks.transaction,
  },
}));

import { requireAdmin } from '@/lib/admin';
import { DELETE, PUT as hide } from './keep/[id]/route';
import { PUT as handle } from './report/[id]/route';

const call = (
  route: (request: Request, props: { params: Promise<{ id: string }> }) => Promise<Response>,
  body?: unknown,
  id = '42',
) => route(new Request('http://localhost/', { method: 'PUT', body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });

const closed = (status: string) => ({ status, handledById: 'admin-1', handledAt: expect.any(Date) });

describe('admin API', () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });
    mocks.updateReports.mockResolvedValue({ count: 1 });
    mocks.transaction.mockResolvedValue([]);
  });

  it.each([null, { user: { id: 'user-1' } }, { user: { id: 'user-1', role: 'member' } }, { user: { role: 'admin' } }])(
    'refuses everyone who is not an admin (%j)',
    async (session) => {
      mocks.auth.mockResolvedValue(session);

      const responses = [
        await call(handle, { status: 'DISMISSED' }), await call(hide, { hidden: true }), await call(DELETE),
      ];
      expect(responses.map(({ status }) => status)).toEqual([403, 403, 403]);
      expect(mocks.updateReports).not.toHaveBeenCalled();
      expect(mocks.transaction).not.toHaveBeenCalled();

      await requireAdmin();
      expect(mocks.redirect).toHaveBeenCalledWith('/');
    },
  );

  it('closes one open report', async () => {
    expect((await call(handle, { status: 'DISMISSED' })).status).toBe(200);
    expect(mocks.updateReports).toHaveBeenCalledWith({
      where: { id: 42, status: 'OPEN' }, data: closed('DISMISSED'),
    });
  });

  it('does not handle a report twice', async () => {
    mocks.updateReports.mockResolvedValue({ count: 0 });

    expect((await call(handle, { status: 'RESOLVED' })).status).toBe(409);
  });

  it('hides a bookmark and resolves its open reports', async () => {
    expect((await call(hide, { hidden: true })).status).toBe(200);
    expect(mocks.updateKeep).toHaveBeenCalledWith({ where: { id: 42 }, data: { hiddenAt: expect.any(Date) } });
    expect(mocks.updateReports).toHaveBeenCalledWith({
      where: { keepId: 42, status: 'OPEN' }, data: closed('RESOLVED'),
    });
  });

  it('shows a bookmark again without touching reports', async () => {
    expect((await call(hide, { hidden: false })).status).toBe(200);
    expect(mocks.updateKeep).toHaveBeenCalledWith({ where: { id: 42 }, data: { hiddenAt: null } });
    expect(mocks.updateReports).not.toHaveBeenCalled();
  });

  it('resolves the reports before deleting the bookmark', async () => {
    expect((await call(DELETE)).status).toBe(200);
    expect(mocks.updateReports.mock.invocationCallOrder[0]).toBeLessThan(mocks.deleteKeep.mock.invocationCallOrder[0]);
    expect(mocks.deleteKeep).toHaveBeenCalledWith({ where: { id: 42 } });
  });

  it('rejects invalid input', async () => {
    expect((await call(handle, { status: 'OPEN' })).status).toBe(400);
    expect((await call(hide, { hidden: 'yes' })).status).toBe(400);
    expect((await call(hide, { hidden: true }, 'abc')).status).toBe(404);
  });

  it('answers 404 for a deleted bookmark, and 500 without the detail otherwise', async () => {
    mocks.transaction.mockRejectedValueOnce(Object.assign(new Error('gone'), { code: 'P2025' }));
    expect((await call(hide, { hidden: true })).status).toBe(404);

    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.transaction.mockRejectedValueOnce(new Error('deadlock detected'));
    const response = await call(DELETE);
    expect([response.status, await response.text()]).toEqual([500, expect.not.stringContaining('deadlock')]);
  });
});
