import { legacyToolDestinations } from './registry';

/** Resolve a legacy tool path before page rendering while preserving query state. */
export function legacyToolRedirect(requestUrl: URL): URL | null {
  const slug = requestUrl.pathname.split('/').filter(Boolean).at(-1);
  if (!requestUrl.pathname.startsWith('/tools/') || !slug) return null;
  const destination = legacyToolDestinations[slug];
  if (!destination) return null;

  const [pathname, presetQuery = ''] = destination.split('?');
  const params = new URLSearchParams(presetQuery);
  requestUrl.searchParams.forEach((value, key) => {
    if (!params.has(key)) params.set(key, value);
  });
  if (!params.get('url')?.trim()) {
    const host = requestUrl.searchParams.get('host');
    if (host) params.set('url', /^[a-z][a-z\d+.-]*:\/\//i.test(host) ? host : `https://${host}`);
  }

  const redirectUrl = new URL(requestUrl);
  redirectUrl.pathname = pathname;
  redirectUrl.search = params.toString();
  return redirectUrl;
}
