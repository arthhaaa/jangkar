"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const PetaInteraktif = dynamic(() => import('@/components/PetaInteraktif'), {
  ssr: false,
  loading: () => <div style={{ height: '100vh', display: 'grid', placeItems: 'center', background: '#f5f5f5' }}>Memuat Peta...</div>,
})

export default function SuperadminPetaPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  useEffect(() => {
    let active = true;
    fetch('/api/peta/laporan-daerah', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Gagal mengambil laporan peta (${response.status})`);
        const data = await response.json();
        if (active) setLaporanList(Array.isArray(data?.laporan) ? data.laporan : []);
      })
      .catch((error) => console.error('Gagal memuat laporan peta superadmin:', error));
    return () => { active = false };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <PetaInteraktif role="admin" laporanList={laporanList} isModeLapor={false} />
    </div>
  )
}
