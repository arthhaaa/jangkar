'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import Navbar from '@/components/Navbar'
import { REPORTS_UPDATED_EVENT, REPORTS_UPDATED_STORAGE_KEY } from '@/lib/report-events'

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
    void fetchLaporan()
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void fetchLaporan()
    }, 10000)
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') void fetchLaporan() }
    const refreshFromStorage = (event: StorageEvent) => { if (event.key === REPORTS_UPDATED_STORAGE_KEY) void fetchLaporan() }
    window.addEventListener('focus', fetchLaporan)
    window.addEventListener(REPORTS_UPDATED_EVENT, fetchLaporan)
    window.addEventListener('storage', refreshFromStorage)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      window.clearInterval(refreshTimer)
      window.removeEventListener('focus', fetchLaporan)
      window.removeEventListener(REPORTS_UPDATED_EVENT, fetchLaporan)
      window.removeEventListener('storage', refreshFromStorage)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <Navbar />
      <PetaInteraktif
        role="warga"
        laporanList={laporanList}
        loading={loading}
        isModeLapor={false}
      />
    </div>
  )
}
