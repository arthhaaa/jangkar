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
        const res = await fetch('/api/v1/peta/laporan-daerah', {
          headers: { Accept: 'application/json' },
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
        console.log('🔍 [DEBUG] Response:', json)

        // ✅ Response: { success, data: { layers: { kekeringan: {features}, droping_air: {features}, titik_mata_air: {features} } } }
        const layers = json?.data?.layers || {}

        // Helper: konversi satu GeoJSON FeatureCollection → array laporan
        const parseFeatures = (fc: any, jenis: string) => {
          if (!fc || !Array.isArray(fc.features)) return []
          return fc.features.map((f: any) => {
            // GeoJSON coordinates = [lng, lat]
            const coords = f?.geometry?.coordinates
            const isValid =
              Array.isArray(coords) &&
              coords.length >= 2 &&
              !isNaN(coords[0]) &&
              !isNaN(coords[1])

            return {
              ...(f.properties || {}),      // id, nama_pelapor, deskripsi, dll.
              jenis_laporan: jenis,
              koordinat: isValid ? coords : null,
            }
          })
        }

        const allRaw = [
          ...parseFeatures(layers.kekeringan, 'kekeringan'),
          ...parseFeatures(layers.droping_air, 'droping'),
          ...parseFeatures(layers.titik_mata_air, 'geolistrik'),
        ]

        const validList = allRaw.filter((i) => i.koordinat !== null)

        console.log('✅ [DEBUG] Total valid:', validList.length)
        console.log('✅ [DEBUG] Sample:', validList[0])

        setLaporanList(validList)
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