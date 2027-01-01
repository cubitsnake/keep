import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ findUnique: vi.fn(), update: vi.fn() }));
vi.mock('@/prisma', () => ({
  prisma: { account: { findUnique: mocks.findUnique }, user: { update: mocks.update } },
}));

import { updateEmailFromGoogle } from './email-sync';

const run = (profile = { email: 'New@Gmail.com', email_verified: true }) =>
  updateEmailFromGoogle({ userId: 'user-1', providerAccountId: 'google-1', profile });

describe('updateEmailFromGoogle', () => {
  beforeEach(() => {
    mocks.findUnique.mockResolvedValue({ userId: 'user-1', user: { email: 'old@gmail.com' } });
    mocks.update.mockResolvedValue({});
  });

  it('stores the address Google verified', async () => {
    expect(await run()).toEqual({
      status: 'email-updated',
      changed: { from: 'old@gmail.com', to: 'new@gmail.com' },
    });
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { email: 'new@gmail.com', emailVerified: expect.any(Date) },
    });
  });

  it.each([
    ['not connected to anyone', null],
    ['connected to someone else', { userId: 'user-2', user: { email: 'x@gmail.com' } }],
  ])('ignores a Google account that is %s', async (_, account) => {
    mocks.findUnique.mockResolvedValue(account);

    expect(await run()).toEqual({ status: 'wrong-account' });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('ignores an unverified address', async () => {
    expect(await run({ email: 'new@gmail.com', email_verified: false })).toEqual({ status: 'email-unverified' });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('leaves a matching address alone', async () => {
    expect(await run({ email: 'OLD@gmail.com', email_verified: true })).toEqual({ status: 'email-unchanged' });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('reports an address that another user has', async () => {
    mocks.update.mockRejectedValue({ code: 'P2002' });

    expect(await run()).toEqual({ status: 'email-taken' });
  });
});
