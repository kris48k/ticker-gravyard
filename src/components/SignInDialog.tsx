import { useEffect, useRef } from 'react'
import { signIn } from 'next-auth/react'
import type { ProviderInfo } from '../lib/useAuthProviders'

interface SignInDialogProps {
  providers: ProviderInfo[]
  /** where to come back to after signing in */
  redirectTo: string
  onClose: () => void
}

/** Popup asking the visitor to sign in before lighting a candle. */
export function SignInDialog({ providers, redirectTo, onClose }: SignInDialogProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    cardRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    // capture, so Escape closes only this popup and not the crypt under it
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onCloseRef.current()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      prev?.focus()
    }
  }, [])

  return (
    <div className="signin" role="dialog" aria-modal="true" aria-labelledby="signin-title" onClick={onClose}>
      <div className="signin__card" ref={cardRef} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="crypt__close" onClick={onClose} aria-label="Close">
          ✕
        </button>
        <div className="signin__candle" aria-hidden="true">
          🕯️
        </div>
        <h2 id="signin-title" className="signin__title">
          Sign in to light a candle
        </h2>
        <p className="signin__text">Your candle will stay on this grave.</p>
        <div className="signin__buttons">
          {providers.length === 0 && <p className="signin__text">Loading…</p>}
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`signin-btn signin-btn--${p.id}`}
              onClick={() => void signIn(p.id, { redirectTo })}
            >
              Continue with {p.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
