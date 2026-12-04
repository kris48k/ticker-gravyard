// Which social logins are turned on. A provider is on only when both its
// client id and secret are set, so a missing key hides its button instead of
// breaking sign-in.

export type ProviderId = 'github' | 'google'

const KEYS: Record<ProviderId, [string, string]> = {
  github: ['AUTH_GITHUB_ID', 'AUTH_GITHUB_SECRET'],
  google: ['AUTH_GOOGLE_ID', 'AUTH_GOOGLE_SECRET'],
}

export function enabledProviders(env: Record<string, string | undefined>): ProviderId[] {
  return (Object.keys(KEYS) as ProviderId[]).filter((id) => {
    const [idKey, secretKey] = KEYS[id]
    return Boolean(env[idKey]?.trim() && env[secretKey]?.trim())
  })
}
