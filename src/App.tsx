'use client'

import { useState } from 'react'
import './App.css'
import { AtmosphereCanvas } from './components/AtmosphereCanvas'
import { BuryView } from './components/BuryView'
import { CemeteryScene } from './components/CemeteryScene'
import { SoundToggle } from './components/SoundToggle'
import { usePrefersReducedMotion } from './lib/motion'

function App() {
  const reduced = usePrefersReducedMotion()
  const [view, setView] = useState<'cemetery' | 'bury'>('cemetery')
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  return (
    <>
      <AtmosphereCanvas
        reduced={reduced}
        hoveredId={view === 'cemetery' ? hoveredId : null}
      />
      {view === 'cemetery' ? (
        // To bring the "Bury your own trade" button back, pass
        // onBury={() => setView('bury')} here.
        <CemeteryScene reduced={reduced} onHover={setHoveredId} />
      ) : (
        <BuryView reduced={reduced} onBack={() => setView('cemetery')} />
      )}
      <SoundToggle />
    </>
  )
}

export default App
