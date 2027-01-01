export const KEEP_NEW_PATH = '/keep/new';

type SearchParams = Promise<{ url?: string | string[] }>;

// `/keep/new?url=...` prefills the form, for bookmarklets and share targets.
export async function sharedUrl(searchParams: SearchParams) {
  const { url } = await searchParams;
  return (Array.isArray(url) ? url[0] : url)?.trim() ?? '';
}

// Signing in returns to the form with the shared URL intact.
export function signInPath(url: string) {
  const target = url ? `${KEEP_NEW_PATH}?${new URLSearchParams({ url })}` : KEEP_NEW_PATH;
  return `/auth/signin?${new URLSearchParams({ callbackUrl: target })}`;
}
