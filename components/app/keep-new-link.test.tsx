// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StrictMode, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import KeepNewLink from './keep-new-link';

let root: Root;
let container: HTMLDivElement;
const clicked = vi.fn();

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  container.addEventListener('click', (event) => {
    event.preventDefault();
    clicked(window.location.search);
  }, true);
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => { root.unmount(); });
  container.remove();
  window.history.replaceState(null, '', '/');
});

async function render(signedIn: boolean, path = '/') {
  window.history.replaceState(null, '', path);
  await act(async () => { root.render(<StrictMode><KeepNewLink signedIn={signedIn} /></StrictMode>); });
  return container.querySelector('a')!.getAttribute('href');
}

it('opens the form when signed in', async () => {
  expect(await render(true)).toBe('/keep/new');
  expect(clicked).not.toHaveBeenCalled();
});

it('goes to sign-in and back to the home page when signed out', async () => {
  expect(await render(false)).toBe('/auth/signin?callbackUrl=%2F%3Fnew%3D1');
});

it('opens the form once after signing in, and forgets the request', async () => {
  await render(true, '/?new=1&page=2');

  expect(clicked).toHaveBeenCalledOnce();
  expect(clicked).toHaveBeenCalledWith('?page=2');
});

it('does not send a signed-out visitor back to sign-in', async () => {
  await render(false, '/?new=1');

  expect(clicked).not.toHaveBeenCalled();
});
