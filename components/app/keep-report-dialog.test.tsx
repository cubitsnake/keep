// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Session } from 'next-auth';

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), signIn: vi.fn(), success: vi.fn(), error: vi.fn() }));

vi.mock('next-auth/react', () => ({ signIn: mocks.signIn }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

import KeepItem from './keep-item';

const session = (id: string) => ({ user: { id }, expires: '' }) as Session;
const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('reporting from KeepItem', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('fetch', mocks.fetch);
    // jsdom has no PointerEvent, which Base UI sends when a radio is clicked.
    vi.stubGlobal('PointerEvent', MouseEvent);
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

  async function openMenu(viewer: Session | null, reports: { id: number }[] = []) {
    const keep = { id: 42, userId: 'author-1', title: 'Example', reports };
    await act(async () => { root.render(<KeepItem session={viewer} keep={keep} />); });
    return menuItem();
  }

  async function menuItem() {
    await act(async () => {
      container.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]')!.click();
    });
    return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      .find(({ textContent }) => textContent?.startsWith('Report'))!;
  }

  async function openDialog() {
    const item = await openMenu(session('user-1'));
    await act(async () => { item.click(); });
  }

  async function choose(label: string) {
    const option = [...document.querySelectorAll<HTMLElement>('form label')]
      .find(({ textContent }) => textContent === label)!;
    await act(async () => { option.querySelector<HTMLElement>('[role="radio"]')!.click(); });
  }

  async function submit() {
    await act(async () => {
      document.querySelector<HTMLElement>('form [type="submit"]')!.click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }

  it('sends the reason, closes, and marks the bookmark as reported', async () => {
    mocks.fetch.mockResolvedValue(answer(201, { message: 'Thanks for your report.' }));
    await openDialog();
    await choose('Spam or advertising');
    await submit();

    const [url, init] = mocks.fetch.mock.calls[0];
    expect([url, init.method, JSON.parse(init.body)])
      .toEqual(['/api/keep/42/report', 'POST', { reason: 'SPAM', detail: '' }]);
    expect(mocks.success).toHaveBeenCalledWith('Thanks for your report.');
    expect(document.querySelector('form')).toBeNull();
    expect((await menuItem()).textContent).toBe('Reported');
  });

  it('asks for a reason, and for details on "Something else"', async () => {
    await openDialog();
    await submit();
    expect(document.body.textContent).toContain('Choose a reason.');

    await choose('Something else');
    await submit();
    expect(document.body.textContent).toContain('Tell us what\'s wrong.');
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('keeps the form open when sending fails', async () => {
    mocks.fetch.mockResolvedValue(answer(500, { error: 'Nope' }));
    await openDialog();
    await choose('Copyright violation');
    await submit();

    expect(mocks.error).toHaveBeenCalledOnce();
    expect(document.querySelector('form')).not.toBeNull();
  });

  it('disables the item once reported, and for the author', async () => {
    const reported = await openMenu(session('user-1'), [{ id: 1 }]);
    expect([reported.textContent, reported.getAttribute('aria-disabled')]).toEqual(['Reported', 'true']);

    await act(async () => { root.unmount(); });
    root = createRoot(container);
    expect((await openMenu(session('author-1'))).getAttribute('aria-disabled')).toBe('true');
  });

  it('sends signed-out visitors to sign in', async () => {
    const item = await openMenu(null);
    await act(async () => { item.click(); });

    expect(mocks.signIn).toHaveBeenCalledOnce();
    expect(document.querySelector('form')).toBeNull();
  });
});
