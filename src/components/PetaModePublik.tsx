'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Navbar from '@/components/Navbar'
import { isApiRecord, type ApiRecord } from '@/lib/report-rows'

const PetaInteraktif = dynamic(() => import('@/components/PetaInteraktif'), { ssr: false, loading: () => <div style={{ height: '100vh', display: 'grid', placeItems: 'center' }}>Memuat Peta...</div> })
const AdminLaporanPage = dynamic(() => import('@/app/dashboard/admin/validasi/laporan/page'), { ssr: false })
const PetugasLapanganPage = dynamic(() => import('@/app/dashboard/petugas/lapangan/page'), { ssr: false })

export default function PetaModePublik({ showNavbar = true, dashboardMode = false }: { showNavbar?: boolean; dashboardMode?: boolean }) {
  const [laporanList, setLaporanList] = useState<ApiRecord[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [isPetugas, setIsPetugas] = useState(false)
  const [roleChecked, setRoleChecked] = useState(false)
  useEffect(() => {
    if (!dashboardMode) {
      setRoleChecked(true)
      return
    }
    let active = true
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((json) => {
        if (!active) return
        const user = json?.data?.user ?? json?.data?.profile ?? json?.data ?? json?.user ?? json?.profile
        const role = String(user?.role ?? user?.id_role ?? '').toLowerCase()
        setIsAdmin(role === 'admin' || role === 'adm')
        setIsPetugas(role === 'petugas' || role === 'ptg')
      })
      .catch(() => { if (active) setIsAdmin(false) })
      .finally(() => { if (active) setRoleChecked(true) })
    return () => { active = false }
  }, [dashboardMode])

  useEffect(() => {
    if (!roleChecked || isAdmin) return
    let active = true
    fetch('/api/peta/laporan-daerah', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((json) => { if (active) setLaporanList(Array.isArray(json?.laporan) ? json.laporan.filter(isApiRecord) : []) })
      .catch(() => { if (active) setLaporanList([]) })
    return () => { active = false }
  }, [roleChecked, isAdmin])

  if (!roleChecked) return <div style={{ position: 'relative', width: '100%', height: '100vh', display: 'grid', placeItems: 'center', background: '#f1f5f9', color: '#475569' }}>Memuat peta...</div>
  if (isAdmin) {
    return <AdminLaporanPage />
  }
  if (isPetugas) {
    return <PetugasLapanganPage />
  }

  return <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
    {showNavbar && <Navbar />}
    <PetaInteraktif role="warga" laporanList={laporanList} isModeLapor={false} />
  </div>
}
