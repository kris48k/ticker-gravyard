import { useEffect, useState } from 'react'
import { getProviders, signIn, signOut, useSession } from 'next-auth/react'

interface ProviderInfo {
  id: string
  name: string
}

/** Social sign-in buttons, or the signed-in visitor with a sign-out button. */
export function AuthButton() {
  const { data: session, status } = useSession()
  const [providers, setProviders] = useState<ProviderInfo[]>([])

  useEffect(() => {
    let alive = true
    getProviders()
      .then((p) => {
        if (alive && p) setProviders(Object.values(p).map(({ id, name }) => ({ id, name })))
      })
      .catch(() => {
        /* auth not set up: show no buttons */
      })
    return () => {
      alive = false
    }
  }, [])

  if (status === 'loading') return null

  if (session?.user) {
    const { name, image } = session.user
    return (
      <div className="auth">
        {image && <img className="auth__avatar" src={image} alt="" width={32} height={32} />}
        <span className="auth__name">{name ?? 'Mourner'}</span>
        <button type="button" className="auth-btn" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    )
  }

  if (providers.length === 0) return null

  return (
    <div className="auth">
      {providers.map((p) => (
        <button key={p.id} type="button" className="auth-btn" onClick={() => void signIn(p.id)}>
          Sign in with {p.name}
        </button>
      ))}
    </div>
  )
}
