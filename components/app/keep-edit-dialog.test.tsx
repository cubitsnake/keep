// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Session } from 'next-auth';

const mocks = vi.hoisted(() => ({ refresh: vi.fn(), fetch: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));

import KeepItem from './keep-item';

const keep = {
  id: 42,
  userId: 'user-1',
  title: 'Example title',
  url: 'https://example.com/',
  description: 'Example description',
  image: null,
};

describe('editing from KeepItem', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('fetch', mocks.fetch);
    // jsdom has no PointerEvent, which Base UI sends when a switch is clicked.
    vi.stubGlobal('PointerEvent', MouseEvent);
    // jsdom's selector engine recurses for seconds on :modal, which Base UI asks
    // about when positioning the menu. jsdom has no top layer, so nothing matches.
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

  async function openMenu(userId: string) {
    const session = { user: { id: userId }, expires: '' } as Session;
    await act(async () => { root.render(<KeepItem session={session} keep={keep} />); });
    await act(async () => {
      container.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]')!.click();
    });
    return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      .find((item) => item.textContent?.trim() === 'Edit')!;
  }

  async function openDialog() {
    const edit = await openMenu('user-1');
    await act(async () => { edit.click(); });
  }

  const input = (name: string) => document.querySelector<HTMLInputElement>(`form [name="${name}"]`)!;

  async function type(name: string, value: string) {
    await act(async () => {
      const element = input(name);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  async function submit() {
    await act(async () => {
      document.querySelector<HTMLElement>('form [type="submit"]')!.click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }

  it('disables Edit for someone else\'s bookmark', async () => {
    const edit = await openMenu('user-2');

    expect(edit.getAttribute('aria-disabled')).toBe('true');
  });

  it('opens prefilled, saves, closes and refreshes', async () => {
    mocks.fetch.mockResolvedValue(Response.json({ message: 'ok' }));
    await openDialog();
    expect(input('title').value).toBe('Example title');
    expect(input('description').value).toBe('Example description');

    await type('title', 'Edited');
    await submit();

    const [url, init] = mocks.fetch.mock.calls[0];
    expect(url).toBe('/api/keep');
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body)).toEqual({
      id: 42,
      title: 'Edited',
      url: 'https://example.com/',
      description: 'Example description',
      image: '',
      isPublic: true,
    });
    expect(mocks.refresh).toHaveBeenCalledOnce();
    expect(document.querySelector('form')).toBeNull();
  });

  it('makes a bookmark private', async () => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ message: 'Saved' })));
    await openDialog();
    await act(async () => { document.querySelector<HTMLElement>('form [role="switch"]')!.click(); });
    expect(document.body.textContent).toContain('Only you can see this bookmark.');
    await submit();

    expect(JSON.parse(mocks.fetch.mock.calls[0][1].body).isPublic).toBe(false);
  });

  it('shows a validation error without calling the API', async () => {
    await openDialog();
    await type('title', '');
    await submit();

    expect(document.body.textContent).toContain('Title is required.');
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('keeps the dialog and input when saving fails', async () => {
    mocks.fetch.mockResolvedValue(Response.json({ error: 'nope' }, { status: 500 }));
    await openDialog();
    await type('title', 'Edited');
    await submit();

    expect(input('title').value).toBe('Edited');
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
