import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ auth: vi.fn(), findUnique: vi.fn(), create: vi.fn() }));

vi.mock('@/auth', () => ({ auth: mocks.auth }));
vi.mock('@/prisma', () => ({
  prisma: { keep: { findUnique: mocks.findUnique }, report: { create: mocks.create } },
}));

import { POST } from './route';

const spam = { reason: 'SPAM', detail: '' };

function report(body: unknown, id = '42') {
  return POST(new Request(`http://localhost/api/keep/${id}/report`, {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }), { params: Promise.resolve({ id }) });
}

const failWith = (code: string) => {
  mocks.create.mockRejectedValue(Object.assign(new Error('Secret detail'), { code }));
};

describe('POST /api/keep/[id]/report', () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ user: { id: 'user-1' } });
    mocks.findUnique.mockResolvedValue({
      userId: 'author-1', title: 'Title', description: 'Text', url: 'https://example.com/', image: '',
    });
    mocks.create.mockResolvedValue({});
  });

  it('saves the report with a copy of the bookmark', async () => {
    expect((await report({ reason: 'OTHER', detail: '  Broken  ' })).status).toBe(201);
    expect(mocks.create).toHaveBeenCalledWith({
      data: {
        keepId: 42,
        reporterId: 'user-1',
        reason: 'OTHER',
        detail: 'Broken',
        keepTitle: 'Title',
        keepDescription: 'Text',
        keepUrl: 'https://example.com/',
        keepImage: '',
      },
    });
  });

  it('requires a session', async () => {
    mocks.auth.mockResolvedValue(null);

    expect((await report(spam)).status).toBe(401);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('refuses a report on your own bookmark', async () => {
    mocks.findUnique.mockResolvedValue({ userId: 'user-1' });

    expect((await report(spam)).status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it.each([
    {},
    { reason: 'BORING', detail: '' },
    { reason: 'OTHER', detail: '   ' },
    { reason: 'SPAM', detail: 'x'.repeat(1001) },
    { ...spam, reporterId: 'user-2' },
    'not json',
  ])('rejects an invalid body (%#)', async (body) => {
    expect((await report(body)).status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('looks only among the bookmarks the user can see', async () => {
    await report(spam);

    expect(mocks.findUnique.mock.calls[0][0].where).toEqual({
      id: 42,
      OR: [{ isPublic: true, hiddenAt: null }, { userId: 'user-1' }],
    });
  });

  it('answers 404 for an invalid ID or a missing bookmark', async () => {
    expect((await report(spam, 'abc')).status).toBe(404);
    mocks.findUnique.mockResolvedValue(null);
    expect((await report(spam)).status).toBe(404);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it.each([['P2002', 409], ['P2003', 404]])('answers %s with %i', async (code, status) => {
    failWith(code);

    expect((await report(spam)).status).toBe(status);
  });

  it('answers 500 on a database failure without leaking the detail', async () => {
    failWith('P1001');
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await report(spam);

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('Secret');
  });
});
