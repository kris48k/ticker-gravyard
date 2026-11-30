import { useEffect, useState } from 'react'
import { createAmbient } from '../lib/ambient'

/** Floating on/off button for the ambient graveyard sound. Off by default. */
export function SoundToggle() {
  const [ambient] = useState(createAmbient)
  const [on, setOn] = useState(false)

  useEffect(() => () => ambient.stop(), [ambient])

  const toggle = async () => {
    if (on) {
      ambient.stop()
      setOn(false)
    } else {
      try {
        await ambient.start()
        setOn(true)
      } catch {
        setOn(false)
      }
    }
  }

  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={on}
      aria-label={on ? 'Turn graveyard sound off' : 'Turn graveyard sound on'}
      onClick={toggle}
    >
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span>
    </button>
  )
}
