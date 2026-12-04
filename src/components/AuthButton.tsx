import { signOut, useSession } from 'next-auth/react'

/** The signed-in visitor and a sign-out button. Sign-in lives in the candle popup. */
export function AuthButton() {
  const { data: session } = useSession()
  if (!session?.user) return null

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
