// Signing in leaves the page (GitHub/Google) and comes back. To light the
// candle the visitor asked for, the stone id rides along in the return URL as
// `?light=<id>` and is taken back out once the candle is lit.

export const LIGHT_PARAM = 'light'

/** Where to come back to after sign-in: this page plus `?light=<id>`. */
export function candleReturnUrl(href: string, id: string): string {
  const url = new URL(href)
  url.searchParams.set(LIGHT_PARAM, id)
  return url.pathname + url.search + url.hash
}

/** The stone id waiting for a candle, if the URL has a known one. */
export function pendingCandle(href: string, knownIds: ReadonlySet<string>): string | null {
  const id = new URL(href).searchParams.get(LIGHT_PARAM)
  return id && knownIds.has(id) ? id : null
}

/** The same URL with `?light=` removed (path, query and hash only). */
export function withoutPendingCandle(href: string): string {
  const url = new URL(href)
  url.searchParams.delete(LIGHT_PARAM)
  return url.pathname + url.search + url.hash
}
