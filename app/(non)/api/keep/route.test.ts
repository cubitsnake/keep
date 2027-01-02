import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  tagIdsFor: vi.fn(),
}));

vi.mock('@/auth', () => ({ auth: mocks.auth }));
vi.mock('@/lib/keep-tags', () => ({ tagIdsFor: mocks.tagIdsFor }));
vi.mock('@/prisma', () => ({
  prisma: {
    keep: {
      create: mocks.create,
      update: mocks.update,
      delete: mocks.remove,
    },
  },
}));

import { DELETE, POST, PUT } from './route';

function request(method: string, body: unknown) {
  return new NextRequest('http://localhost/api/keep', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('/api/keep', () => {
  beforeEach(() => {
    mocks.auth.mockResolvedValue({ user: { id: 'user-1', role: 'member' } });
    mocks.create.mockResolvedValue({});
    mocks.tagIdsFor.mockResolvedValue([]);
    mocks.update.mockResolvedValue({});
    mocks.remove.mockResolvedValue({});
  });

  it('rejects unauthenticated writes', async () => {
    mocks.auth.mockResolvedValue(null);

    const response = await POST(request('POST', {
      title: 'Example',
      url: 'https://example.com',
    }));

    expect(response.status).toBe(401);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it.each(['javascript:alert(1)', 'file:///etc/passwd'])('rejects unsafe URL %s', async (url) => {
    const response = await POST(request('POST', { title: 'Unsafe', url }));

    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('rejects mass-assignment fields', async () => {
    const response = await POST(request('POST', {
      title: 'Example',
      url: 'https://example.com',
      userId: 'attacker-selected-user',
      createdAt: '2000-01-01',
    }));

    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('uses the authenticated user ID when creating a bookmark', async () => {
    const response = await POST(request('POST', {
      title: 'Example',
      description: '',
      url: 'https://example.com',
      image: '',
    }));

    expect(response.status).toBe(201);
    expect(mocks.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: 'user-1' }),
    });
  });

  it.each([[undefined, true], [false, false]])('saves isPublic %s as %s', async (isPublic, saved) => {
    await POST(request('POST', { title: 'Example', url: 'https://example.com', isPublic }));

    expect(mocks.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ isPublic: saved }),
    });
  });

  it('saves hashtags as the author\'s, public unless asked otherwise', async () => {
    mocks.tagIdsFor.mockResolvedValue([7]);
    const body = { title: 'Example', url: 'https://example.com', tags: ['#React', 'react'] };

    await POST(request('POST', body));
    await POST(request('POST', { ...body, tagsPublic: false }));

    expect(mocks.tagIdsFor).toHaveBeenCalledWith(['react']);
    expect(mocks.create.mock.calls.map(([{ data }]) => data.tags.create)).toEqual([
      [{ tagId: 7, userId: 'user-1', isPublic: true }],
      [{ tagId: 7, userId: 'user-1', isPublic: false }],
    ]);
  });

  describe('PUT', () => {
    const fields = {
      title: 'Edited',
      description: '',
      url: 'https://example.com/edited',
      image: '',
      isPublic: false,
    };

    it('rejects unauthenticated edits', async () => {
      mocks.auth.mockResolvedValue(null);

      const response = await PUT(request('PUT', { id: 42, ...fields }));

      expect(response.status).toBe(401);
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it.each([
      ['an unsafe URL', { id: 42, ...fields, url: 'javascript:alert(1)' }],
      ['a mass-assignment field', { id: 42, ...fields, userId: 'user-2' }],
      ['a missing ID', fields],
      ['an omitted field', { id: 42, ...fields, isPublic: undefined }],
    ])('rejects %s', async (_, body) => {
      const response = await PUT(request('PUT', body));

      expect(response.status).toBe(400);
      expect(mocks.update).not.toHaveBeenCalled();
    });

    it.each(['member', 'admin'])('scopes edits by a %s to their own bookmarks', async (role) => {
      mocks.auth.mockResolvedValue({ user: { id: 'user-1', role } });

      const response = await PUT(request('PUT', { id: 42, ...fields }));

      expect(response.status).toBe(200);
      expect(mocks.update).toHaveBeenCalledWith({
        where: { id: 42, userId: 'user-1' },
        data: fields,
      });
    });

    it('returns 404 when no owned bookmark matches', async () => {
      mocks.update.mockRejectedValue({ code: 'P2025' });

      const response = await PUT(request('PUT', { id: 42, ...fields }));

      expect(response.status).toBe(404);
    });
  });

  it('scopes deletion to the authenticated owner', async () => {
    const response = await DELETE(request('DELETE', { id: 42 }));

    expect(response.status).toBe(200);
    expect(mocks.remove).toHaveBeenCalledWith({
      where: { id: 42, userId: 'user-1' },
    });
  });

  it('allows an administrator to delete by ID', async () => {
    mocks.auth.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });

    await DELETE(request('DELETE', { id: 42 }));

    expect(mocks.remove).toHaveBeenCalledWith({ where: { id: 42 } });
  });
});
