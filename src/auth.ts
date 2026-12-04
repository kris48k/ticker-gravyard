import NextAuth from 'next-auth'
import type { Provider } from 'next-auth/providers'
import GitHub from 'next-auth/providers/github'
import Google from 'next-auth/providers/google'
import PostgresAdapter from '@auth/pg-adapter'
import { pool } from './lib/db'
import { enabledProviders } from './lib/authProviders'

// GitHub() and Google() read AUTH_GITHUB_ID/SECRET and AUTH_GOOGLE_ID/SECRET
// from the environment by themselves.
const ALL: Record<string, () => Provider> = {
  github: () => GitHub,
  google: () => Google,
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PostgresAdapter(pool),
  providers: enabledProviders(process.env).map((id) => ALL[id]()),
  // sessions live in the `sessions` table, so a sign-out ends them for real
  session: { strategy: 'database' },
})
