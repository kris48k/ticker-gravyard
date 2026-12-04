import { useEffect, useState } from 'react'
import { getProviders } from 'next-auth/react'

export interface ProviderInfo {
  id: string
  name: string
}

/** The social logins the server has turned on. `ready` is false until known. */
export function useAuthProviders(): { providers: ProviderInfo[]; ready: boolean } {
  const [state, setState] = useState<{ providers: ProviderInfo[]; ready: boolean }>({
    providers: [],
    ready: false,
  })

  useEffect(() => {
    let alive = true
    getProviders()
      .then((p) => {
        if (!alive) return
        const providers = p ? Object.values(p).map(({ id, name }) => ({ id, name })) : []
        setState({ providers, ready: true })
      })
      .catch(() => {
        if (alive) setState({ providers: [], ready: true }) // auth not set up
      })
    return () => {
      alive = false
    }
  }, [])

  return state
}
