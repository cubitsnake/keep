// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  update: vi.fn(),
  signOut: vi.fn(),
  fetch: vi.fn(),
  error: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, update: mocks.update }),
  signOut: mocks.signOut,
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: mocks.error } }));

import SettingsAccount from './page';

describe('account settings', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('fetch', mocks.fetch);
    mocks.fetch.mockImplementation(async () => Response.json({ username: 'person', message: 'ok' }));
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

  const render = () => act(async () => { root.render(<SettingsAccount />); });
  const button = (text: string) => [...document.querySelectorAll('button')]
    .find((item) => item.textContent?.includes(text))!;
  const click = (text: string) => act(async () => { button(text).click(); });

  async function confirmDeletion() {
    await click('Delete your account');
    const input = document.querySelector<HTMLInputElement>('#checkAgain')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'DELETE');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await click('I want to delete my account');
  }

  it('cannot save before the current username has loaded', async () => {
    mocks.fetch.mockReturnValue(new Promise(() => {}));
    await render();

    expect(button('Update username').disabled).toBe(true);
  });

  it('reloads the session after saving the username', async () => {
    await render();
    await click('Update username');

    expect(mocks.fetch).toHaveBeenLastCalledWith('/api/user/me/username', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ username: 'person' }),
    }));
    expect(mocks.update).toHaveBeenCalledWith({});
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it('signs out after deleting the account', async () => {
    await render();
    await confirmDeletion();

    expect(mocks.fetch).toHaveBeenLastCalledWith('/api/user/me', expect.objectContaining({ method: 'DELETE' }));
    expect(mocks.signOut).toHaveBeenCalled();
  });

  it('tells the user when the deletion response is unreadable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await render();
    mocks.fetch.mockImplementation(async () => new Response('<html>', { status: 404 }));
    await confirmDeletion();

    expect(mocks.error).toHaveBeenCalledWith('Failed to delete account.');
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});
