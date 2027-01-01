// Builds a CSS `url()` for an inline style from a user-supplied address. React
// does not escape style values when rendering on the server, so an unquoted
// `)` or `;` in the address could otherwise add declarations of its own.
export function cssUrl(value?: string | null, fallback?: string): string {
  const url = value || fallback;
  if (!url) return 'none';
  return `url("${url.replace(/["\\\u0000-\u001f\u007f]/g, encodeURIComponent)}")`;
}
