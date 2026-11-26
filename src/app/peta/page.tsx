'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import Navbar from '@/components/Navbar'

const PetaInteraktif = dynamic(() => import('@/components/PetaInteraktif'), {
  ssr: false,
  loading: () => (
    <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f5f5' }}>
      <p>Memuat Peta...</p>
    </div>
  ),
})

export default function PetaPage() {
  const [laporanList, setLaporanList] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchLaporan() {
      try {
        // ✅ Endpoint PUBLIK (200 tanpa token) — sudah diverifikasi via curl
        const res = await fetch('/api/peta/laporan-daerah', {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        })

        if (!res.ok) {
          if (res.status === 401) {
            console.warn('Guest tidak memiliki akses.')
            setLaporanList([])
            return
          }
          throw new Error(`HTTP ${res.status}`)
        }

        const json = await res.json()
        setLaporanList(Array.isArray(json?.laporan) ? json.laporan : [])
      } catch (error) {
        console.error('Gagal fetch laporan:', error)
        setLaporanList([])
      } finally {
        setLoading(false)
      }
    }
    fetchLaporan()
  }, [])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <Navbar />
      <PetaInteraktif
        role="admin"
        laporanList={laporanList}
        loading={loading}
        isModeLapor={false}
      />
    </div>
  )
}