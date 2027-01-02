// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import KeepNewForm from './keep-new-form';

const metadata = { title: 'Fetched', description: 'About', image: '' };

describe('KeepNewForm', () => {
  const fetchMock = vi.fn();
  const onSaved = vi.fn();
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('fetch', fetchMock);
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

  const input = (name: string) => container.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
  const submitButton = () => container.querySelector<HTMLButtonElement>('[type="submit"]')!;

  const render = (initialUrl?: string) => act(async () => {
    root.render(<KeepNewForm initialUrl={initialUrl} cancel={null} onSaved={onSaved} />);
  });

  const enterUrl = (value: string, { paste }: { paste: boolean }) => act(async () => {
    if (paste) input('url').dispatchEvent(new Event('paste', { bubbles: true }));
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input('url'), value);
    input('url').dispatchEvent(new Event('input', { bubbles: true }));
  });

  const submit = () => act(async () => {
    submitButton().click();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

  it('fills the details from a pasted URL and saves them', async () => {
    fetchMock.mockResolvedValueOnce(Response.json(metadata));
    fetchMock.mockResolvedValueOnce(Response.json({ message: 'ok' }, { status: 201 }));
    await render();
    await enterUrl('https://example.com/?a=1', { paste: true });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/draw?q=https%3A%2F%2Fexample.com%2F%3Fa%3D1');
    expect(input('title').value).toBe('Fetched');

    await submit();

    const [url, init] = fetchMock.mock.calls[1];
    expect([url, init.method]).toEqual(['/api/keep', 'POST']);
    expect(JSON.parse(init.body)).toEqual({ url: 'https://example.com/?a=1', ...metadata, isPublic: true, tags: [], tagsPublic: true });
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it('saves a hashtag that was typed without Enter', async () => {
    fetchMock.mockResolvedValueOnce(Response.json(metadata));
    fetchMock.mockResolvedValue(Response.json({ tags: [] }));
    await render('https://example.com');
    await act(async () => {
      const field = container.querySelector<HTMLInputElement>('input[list]')!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, '#React');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await submit();

    const [, init] = fetchMock.mock.calls.find(([url]) => url === '/api/keep')!;
    expect(JSON.parse(init.body).tags).toEqual(['react']);
  });

  it('does not look up a URL that is typed', async () => {
    await render();
    await enterUrl('https://example.com', { paste: false });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('looks up a prefilled URL on load', async () => {
    fetchMock.mockResolvedValue(Response.json(metadata));
    await render('https://example.com');

    expect(input('url').value).toBe('https://example.com');
    expect(input('title').value).toBe('Fetched');
  });

  it('does not look up a prefilled value that is not a web address', async () => {
    await render('javascript:alert(1)');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(submitButton().disabled).toBe(false);
  });

  it('stays usable when the lookup fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchMock.mockResolvedValue(Response.json({ error: 'nope' }, { status: 400 }));
    await render('https://example.com');

    expect(input('title').value).toBe('');
    expect(submitButton().disabled).toBe(false);
  });

  it('keeps the input when saving fails', async () => {
    fetchMock.mockResolvedValueOnce(Response.json(metadata));
    fetchMock.mockResolvedValueOnce(Response.json({ error: 'nope' }, { status: 500 }));
    await render('https://example.com');
    await submit();

    expect(input('title').value).toBe('Fetched');
    expect(onSaved).not.toHaveBeenCalled();
  });
});
