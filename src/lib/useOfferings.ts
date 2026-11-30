import { useCallback, useEffect, useState } from 'react'
import { addOffering, loadOfferings, saveOfferings } from './offerings'
import type { OfferingKind, OfferingsMap } from './offerings'

/** Offerings state, saved to the browser whenever it changes. */
export function useOfferings(): { map: OfferingsMap; offer: (id: string, kind: OfferingKind) => void } {
  const [map, setMap] = useState<OfferingsMap>(() => loadOfferings())

  useEffect(() => {
    saveOfferings(map)
  }, [map])

  const offer = useCallback((id: string, kind: OfferingKind) => {
    setMap((m) => addOffering(m, id, kind))
  }, [])

  return { map, offer }
}
