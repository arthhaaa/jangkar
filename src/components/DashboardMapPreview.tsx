'use client'

import dynamic from 'next/dynamic'

const DashboardSatelliteMap = dynamic(() => import('./DashboardSatelliteMap'), {
  ssr: false,
  loading: () => <div aria-label="Memuat peta satelit Kabupaten Jember" style={{ width: '100%', height: '100%', minHeight: 280, background: 'linear-gradient(135deg, #dce8dd, #c8d7d0)' }} />,
})

export default function DashboardMapPreview() {
  return <DashboardSatelliteMap />
}
