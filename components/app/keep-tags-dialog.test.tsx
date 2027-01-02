// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Session } from 'next-auth';

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), refresh: vi.fn(), signIn: vi.fn() }));

vi.mock('next-auth/react', () => ({ signIn: mocks.signIn }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import KeepItem from './keep-item';

const session = (id: string) => ({ user: { id }, expires: '' }) as Session;
const tag = (userId: string, name: string, isPublic: boolean) => ({ userId, isPublic, tag: { name } });

describe('hashtags on KeepItem', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('fetch', mocks.fetch);
    vi.stubGlobal('PointerEvent', MouseEvent);
    mocks.fetch.mockImplementation(async () => Response.json({ message: 'ok', tags: [] }));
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

  async function render(viewer: Session | null, tags: ReturnType<typeof tag>[] = []) {
    const keep = { id: 42, userId: 'author-1', title: 'Example', tags };
    await act(async () => { root.render(<KeepItem session={viewer} keep={keep} />); });
  }

  async function openDialog() {
    await act(async () => {
      container.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]')!.click();
    });
    await act(async () => {
      [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
        .find(({ textContent }) => textContent === 'Hashtags')!.click();
    });
  }

  const field = () => document.querySelector<HTMLInputElement>('form input[list]')!;
  const chips = () => [...document.querySelectorAll('form li')].map(({ textContent }) => textContent);

  async function type(value: string) {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(), value);
      field().dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  const press = (init: KeyboardEventInit) => act(async () => {
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }));
  });

  async function save() {
    await act(async () => { document.querySelector<HTMLElement>('form [type="submit"]')!.click(); });
    const call = mocks.fetch.mock.calls.find(([, init]) => init?.method === 'PUT');
    return call && [call[0], JSON.parse(call[1].body)];
  }

  it('links each hashtag once, and marks the private ones', async () => {
    await render(session('user-1'), [
      tag('author-1', 'react', true), tag('user-1', 'react', false), tag('user-1', '나중에', false),
    ]);

    const links = [...container.querySelectorAll<HTMLAnchorElement>('[aria-label="Hashtags"] a')];
    expect(links.map((link) => [link.textContent, link.getAttribute('href'), !!link.querySelector('svg')])).toEqual([
      ['#react', '?tag=react', false],
      ['#나중에', `?tag=${encodeURIComponent('나중에')}`, true],
    ]);
  });

  it('edits only your own hashtags on someone else\'s bookmark, without a public switch', async () => {
    await render(session('user-1'), [tag('author-1', 'react', true), tag('user-1', 'mine', false)]);
    await openDialog();
    expect(chips()).toEqual(['#mine']);
    expect(document.querySelector('form [role="switch"]')).toBeNull();

    await type('#New One');
    await press({});
    expect(chips()).toEqual(['#mine', '#new-one']);

    expect(await save()).toEqual(['/api/keep/42/tags', { tags: ['mine', 'new-one'] }]);
    expect(mocks.refresh).toHaveBeenCalledOnce();
    expect(document.querySelector('form')).toBeNull();
  });

  it('lets the author make the hashtags private', async () => {
    await render(session('author-1'), [tag('author-1', 'react', true)]);
    await openDialog();
    await act(async () => { document.querySelector<HTMLElement>('form [role="switch"]')!.click(); });

    expect((await save())![1]).toEqual({ tags: ['react'], isPublic: false });
  });

  it('does not add a hashtag while a Korean syllable is being composed', async () => {
    await render(session('user-1'));
    await openDialog();
    await type('개바');
    await press({ isComposing: true });

    expect(chips()).toEqual([]);
  });

  it('includes unfinished text when saving, and stops if it is invalid', async () => {
    await render(session('user-1'));
    await openDialog();
    await type('c++');
    expect(await save()).toBeUndefined();
    expect(document.querySelector('form')!.textContent).toContain('Use letters');

    await type('css');
    expect((await save())![1]).toEqual({ tags: ['css'] });
  });

  it('sends signed-out visitors to sign in', async () => {
    await render(null);
    await openDialog();

    expect(mocks.signIn).toHaveBeenCalledOnce();
  });
});
