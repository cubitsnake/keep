export const KEEP_NEW_PATH = '/keep/new';

// Opens the form in its dialog over the home page. Only navigating within the
// app does that, so the trigger on the home page looks for this after a load.
export const KEEP_NEW_PARAM = 'new';
const HOME_WITH_FORM = `/?${KEEP_NEW_PARAM}=1`;

type SearchParams = Promise<{ url?: string | string[] }>;

// `/keep/new?url=...` prefills the form, for bookmarklets and share targets.
export async function sharedUrl(searchParams: SearchParams) {
  const { url } = await searchParams;
  return (Array.isArray(url) ? url[0] : url)?.trim() ?? '';
}

// Whether someone is signing in to add a bookmark.
export function isKeepNewCallback(callbackUrl?: unknown) {
  return typeof callbackUrl === 'string' && (
    callbackUrl === HOME_WITH_FORM || callbackUrl.split('?')[0] === KEEP_NEW_PATH
  );
}

// For the trigger on the home page: signing in returns there and opens the form.
export const TRIGGER_SIGN_IN_PATH = `/auth/signin?${new URLSearchParams({ callbackUrl: HOME_WITH_FORM })}`;

// Signing in returns to the form with the shared URL intact.
export function signInPath(url: string) {
  const target = url ? `${KEEP_NEW_PATH}?${new URLSearchParams({ url })}` : KEEP_NEW_PATH;
  return `/auth/signin?${new URLSearchParams({ callbackUrl: target })}`;
}
