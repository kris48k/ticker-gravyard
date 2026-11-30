'use client'

import dynamic from 'next/dynamic'

// The whole scene is canvas, audio and browser storage, so it renders in the
// browser only. This also avoids server/client mismatches.
const App = dynamic(() => import('../App'), { ssr: false })

export default function ClientApp() {
  return <App />
}
