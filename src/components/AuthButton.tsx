import { signOut, useSession } from 'next-auth/react'

/** The signed-in visitor and a sign-out button. Sign-in lives in the candle popup. */
export function AuthButton() {
  const { data: session } = useSession()
  if (!session?.user) return null

  const { name, image } = session.user
  return (
    <div className="auth">
      {image && (
        <button
          type="button"
          title="Sign out"
          aria-label={`Sign out ${name ?? ''}`.trim()}
          onClick={() => void signOut()}
          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}
        >
          <img className="auth__avatar" src={image} alt="" width={32} height={32} />
        </button>
      )}
    </div>
  )
}
