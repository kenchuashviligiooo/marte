import { useState, useEffect } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Building } from '@/types'

export function useBuildingData(buildingId: string) {
  const [building, setBuilding] = useState<Building | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!buildingId) { setLoading(false); return }
    const unsub = onSnapshot(doc(db, 'buildings', buildingId), snap => {
      if (snap.exists()) {
        setBuilding({ id: snap.id, ...snap.data() } as Building)
      } else {
        setBuilding(null)
      }
      setLoading(false)
    })
    return unsub
  }, [buildingId])

  return { building, loading }
}
