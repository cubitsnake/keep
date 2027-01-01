import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ auth: vi.fn(), remove: vi.fn() }));

vi.mock('@/auth', () => ({ auth: mocks.auth }));
vi.mock('@/prisma', () => ({ prisma: { user: { delete: mocks.remove } } }));

import { DELETE } from './route';

describe('DELETE /api/user/me', () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ user: { id: 'user-1' } });
    mocks.remove.mockResolvedValue({});
  });

  it('rejects unauthenticated deletion', async () => {
    mocks.auth.mockResolvedValue(null);

    expect((await DELETE()).status).toBe(401);
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it('deletes only the signed-in user', async () => {
    expect((await DELETE()).status).toBe(200);
    expect(mocks.remove).toHaveBeenCalledWith({ where: { id: 'user-1' } });
  });

  it('reports a failed deletion', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.remove.mockRejectedValue(new Error('db down'));

    expect((await DELETE()).status).toBe(500);
  });
});
