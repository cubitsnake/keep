import type { Adapter, AdapterSession } from 'next-auth/adapters';

export const SOCIAL_PROVIDERS = [
  { id: 'google', name: 'Google' },
  { id: 'github', name: 'GitHub' },
] as const;

export type SocialProviderId = (typeof SOCIAL_PROVIDERS)[number]['id'];

export const SIGN_IN_METHODS_PATH = '/settings/sign-in';

// Results of a round trip to a provider, carried back in `?status=`.
export const SIGN_IN_STATUS = {
  'connected': { ok: true, text: 'Your account is connected.' },
  'email-updated': { ok: true, text: 'Your email address is updated.' },
  'email-unchanged': { ok: true, text: 'Your email address already matches your Google account.' },
  'email-taken': { ok: false, text: 'Another KEEP account already uses that email address.' },
  'email-unverified': { ok: false, text: "Google hasn't verified that email address." },
  'wrong-account': { ok: false, text: "That Google account isn't connected to your KEEP account." },
  'already-linked': { ok: false, text: 'That account is already connected to another KEEP account.' },
  'failed': { ok: false, text: "Couldn't complete the request. Please try again." },
} as const;

export type SignInStatus = keyof typeof SIGN_IN_STATUS;

export function signInStatusPath(status: SignInStatus) {
  return `${SIGN_IN_METHODS_PATH}?status=${status}`;
}

export function isSignInStatus(value: unknown): value is SignInStatus {
  return typeof value === 'string' && Object.hasOwn(SIGN_IN_STATUS, value);
}

export function isSocialProvider(value: unknown): value is SocialProviderId {
  return SOCIAL_PROVIDERS.some(({ id }) => id === value);
}

export function callbackProvider(pathname?: string) {
  return pathname?.match(/\/callback\/([\w-]+)$/)?.[1] ?? null;
}

// Auth.js does not tell the adapter how a session was started, so the provider
// comes from the callback URL being handled.
export function withSessionProvider(adapter: Adapter, provider: string | null): Adapter {
  const { createSession } = adapter;
  if (!createSession || !provider) return adapter;
  return {
    ...adapter,
    createSession: (session) => createSession({ ...session, provider } as AdapterSession),
  };
}
