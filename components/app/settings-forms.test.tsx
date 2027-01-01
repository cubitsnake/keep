// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, type ReactNode } from 'react';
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

import SettingsDeleteAccount from './settings-delete-account';
import SettingsProfileForm from './settings-profile-form';
import SettingsUsernameForm from './settings-username-form';

describe('settings forms', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('fetch', mocks.fetch);
    mocks.fetch.mockImplementation(async () => Response.json({ message: 'ok' }));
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

  const render = (node: ReactNode) => act(async () => { root.render(node); });
  const button = (text: string) => [...document.querySelectorAll('button')]
    .find((item) => item.textContent?.includes(text))!;
  const click = (text: string) => act(async () => { button(text).click(); });

  const type = (selector: string, value: string) => act(async () => {
    const input = document.querySelector<HTMLInputElement>(selector)!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  async function confirmDeletion() {
    await render(<SettingsDeleteAccount />);
    await click('Delete account');
    await type('#checkAgain', 'DELETE');
    await click('Delete my account');
  }

  it('reloads the session after saving the username', async () => {
    await render(<SettingsUsernameForm username="person" />);
    await type('[name=username]', 'person-2');
    await click('Update username');

    expect(mocks.fetch).toHaveBeenLastCalledWith('/api/user/me/username', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ username: 'person-2' }),
    }));
    expect(mocks.update).toHaveBeenCalledWith({});
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it('shows a taken username next to the field and keeps the input', async () => {
    mocks.fetch.mockImplementation(async () => Response.json({ error: 'Taken.' }, { status: 409 }));
    await render(<SettingsUsernameForm username="person" />);
    await type('[name=username]', 'other');
    await click('Update username');

    expect(container.textContent).toContain('Taken.');
    expect(container.querySelector<HTMLInputElement>('[name=username]')!.value).toBe('other');
    expect(mocks.update).not.toHaveBeenCalled();
  });

  const profile = { nick: 'Person', bio: '', url: '', photo: 'https://example.com/old.png' };

  it('reverts to the provider image and never sends the email', async () => {
    await render(
      <SettingsProfileForm email="person@example.com" providerImage="https://example.com/provider.png" values={profile} />,
    );
    await click('revert');
    await click('Update profile');

    expect(mocks.fetch).toHaveBeenLastCalledWith('/api/user/me/profile', expect.objectContaining({
      body: JSON.stringify({ ...profile, photo: 'https://example.com/provider.png' }),
    }));
    expect(mocks.update).toHaveBeenCalledWith({});
  });

  it('explains an invalid profile before sending it', async () => {
    await render(<SettingsProfileForm email="person@example.com" providerImage="" values={profile} />);
    await type('[name=url]', 'javascript:alert(1)');
    await click('Update profile');

    expect(container.textContent).toContain('Enter a URL that starts with http:// or https://.');
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('signs out after deleting the account', async () => {
    await confirmDeletion();

    expect(mocks.fetch).toHaveBeenLastCalledWith('/api/user/me', expect.objectContaining({ method: 'DELETE' }));
    expect(mocks.signOut).toHaveBeenCalled();
  });

  it('tells the user when the deletion response is unreadable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.fetch.mockImplementation(async () => new Response('<html>', { status: 404 }));
    await confirmDeletion();

    expect(mocks.error).toHaveBeenCalledWith("Couldn't delete your account.");
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});
