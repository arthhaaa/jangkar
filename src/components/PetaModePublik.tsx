'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Navbar from '@/components/Navbar'

const PetaInteraktif = dynamic(() => import('@/components/PetaInteraktif'), { ssr: false, loading: () => <div style={{ height: '100vh', display: 'grid', placeItems: 'center' }}>Memuat Peta...</div> })

export default function PetaModePublik() {
  const [laporanList, setLaporanList] = useState<any[]>([])
  useEffect(() => {
    let active = true
    fetch('/api/peta/laporan-daerah', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((json) => { if (active) setLaporanList(Array.isArray(json?.laporan) ? json.laporan : []) })
      .catch(() => { if (active) setLaporanList([]) })
    return () => { active = false }
  }, [])
  return <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
    <Navbar />
    <PetaInteraktif role="warga" laporanList={laporanList} isModeLapor={false} />
  </div>
}
