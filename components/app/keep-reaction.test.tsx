// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Session } from 'next-auth';

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), signIn: vi.fn(), toastError: vi.fn(), toastSuccess: vi.fn() }));

vi.mock('next-auth/react', () => ({ signIn: mocks.signIn }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('sonner', () => ({ toast: { error: mocks.toastError, success: mocks.toastSuccess } }));

import KeepItem from './keep-item';

const session = (id: string) => ({ user: { id }, expires: '' }) as Session;
const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('reacting from KeepItem', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('fetch', mocks.fetch);
    // See keep-edit-dialog.test.tsx: jsdom is very slow to answer :modal.
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector) {
      return selector !== ':modal' && matches.call(this, selector);
    });
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function render(viewer: Session | null, type?: 'LIKE' | 'DISLIKE') {
    const keep = {
      id: 42,
      userId: 'author-1',
      title: 'Example',
      reactions: type ? [{ type }] : [],
      _count: { reactions: 5 },
    };
    await act(async () => { root.render(<KeepItem session={viewer} keep={keep} />); });
  }

  const items = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const like = () => items()[0];
  const sent = () => mocks.fetch.mock.calls.map(([url, init]) => [url, init.method, JSON.parse(init.body)]);

  async function openMenu() {
    if (items().length) return;
    await act(async () => {
      container.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]')!.click();
    });
  }

  async function click(label: string) {
    await openMenu();
    const item = items().find(({ textContent }) => textContent?.replace(/\d+$/, '') === label)!;
    await act(async () => { item.click(); });
  }

  async function labels() {
    await openMenu();
    return items().slice(0, 2).map(({ textContent }) => textContent);
  }

  it('shows the like at once, then the count from the server', async () => {
    let respond!: (response: Response) => void;
    mocks.fetch.mockReturnValue(new Promise((resolve) => { respond = resolve; }));
    await render(session('user-1'));

    await click('Like');
    expect(await labels()).toEqual(['Remove like6', 'Dislike']);

    // Ignored until the first request is done.
    await click('Remove like');
    expect(sent()).toEqual([['/api/keep/42/reaction', 'PUT', { type: 'LIKE' }]]);

    await act(async () => { respond(answer(200, { type: 'LIKE', likes: 9 })); });
    expect(await labels()).toEqual(['Remove like9', 'Dislike']);
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith('Liked.');
  });

  it('removes a like that is clicked again', async () => {
    mocks.fetch.mockResolvedValue(answer(200, { type: null, likes: 4 }));
    await render(session('user-1'), 'LIKE');

    await click('Remove like');

    expect(sent()[0][2]).toEqual({ type: null });
    expect(await labels()).toEqual(['Like4', 'Dislike']);
  });

  it('replaces a like with a dislike', async () => {
    mocks.fetch.mockResolvedValue(answer(200, { type: 'DISLIKE', likes: 4 }));
    await render(session('user-1'), 'LIKE');

    await click('Dislike');

    expect(sent()[0][2]).toEqual({ type: 'DISLIKE' });
    expect(await labels()).toEqual(['Like4', 'Remove dislike']);
  });

  it('puts the previous state back when saving fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.fetch.mockResolvedValue(answer(500, { error: 'Nope' }));
    await render(session('user-1'));

    await click('Like');

    expect(await labels()).toEqual(['Like5', 'Dislike']);
    expect(mocks.toastError).toHaveBeenCalledOnce();
  });

  it('sends signed-out visitors to sign in', async () => {
    await render(null);

    await click('Like');

    expect(mocks.signIn).toHaveBeenCalledOnce();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('shows authors the count without letting them react', async () => {
    await render(session('author-1'));

    await openMenu();

    expect(like().getAttribute('aria-disabled')).toBe('true');
    expect(like().textContent).toBe('Like5');
  });
});
