"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { isApiRecord, type ApiRecord } from '@/lib/report-rows';

const PetaInteraktif = dynamic(() => import('@/components/PetaInteraktif'), {
  ssr: false,
  loading: () => <div style={{ height: '100vh', display: 'grid', placeItems: 'center', background: '#f5f5f5' }}>Memuat Peta...</div>,
})

export default function SuperadminPetaPage() {
  const [laporanList, setLaporanList] = useState<ApiRecord[]>([]);
  useEffect(() => {
    let active = true;
    const fetchReports = async () => {
      try {
        const response = await fetch('/api/peta/laporan-daerah', { cache: 'no-store' });
        if (!response.ok) throw new Error(`Gagal mengambil laporan peta (${response.status})`);
        const data = await response.json();
        if (active) setLaporanList(Array.isArray(data?.laporan) ? data.laporan.filter(isApiRecord) : []);
      } catch (error) {
        console.error('Gagal memuat laporan peta superadmin:', error);
      }
    };
    void fetchReports();
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void fetchReports();
    }, 20000);
    window.addEventListener('focus', fetchReports);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', fetchReports);
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <PetaInteraktif role="admin" laporanList={laporanList} isModeLapor={false} />
    </div>
  )
}
