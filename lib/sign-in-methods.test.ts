import { describe, expect, it, vi } from 'vitest';
import type { Adapter } from 'next-auth/adapters';
import { callbackProvider, isSignInStatus, withSessionProvider } from './sign-in-methods';

describe('sign-in methods', () => {
  it('reads the provider from a callback URL', () => {
    expect(callbackProvider('/api/auth/callback/google')).toBe('google');
    expect(callbackProvider('/api/auth/session')).toBeNull();
    expect(callbackProvider(undefined)).toBeNull();
  });

  it('records the provider on new sessions', async () => {
    const createSession = vi.fn();
    const session = { sessionToken: 't', userId: 'u', expires: new Date() };
    await withSessionProvider({ createSession } as Adapter, 'github').createSession!(session);

    expect(createSession).toHaveBeenCalledWith({ ...session, provider: 'github' });
  });

  it('only accepts known statuses', () => {
    expect(isSignInStatus('connected')).toBe(true);
    expect(isSignInStatus('toString')).toBe(false);
    expect(isSignInStatus(['connected'])).toBe(false);
  });
});
