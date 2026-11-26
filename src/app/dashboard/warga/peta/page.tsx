"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { ssr: false });

export default function PetaWargaPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLaporan() {
      try {
        const res = await fetch('/api/peta/laporan-daerah', { cache: 'no-store' });
        if (!res.ok) throw new Error(`Gagal mengambil laporan peta (${res.status})`);
        const data = await res.json();
        setLaporanList(Array.isArray(data?.laporan) ? data.laporan : []);
      } catch (error) { console.error(error) } finally { setLoading(false) }
    }
    fetchLaporan();
  }, []);

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <PetaInteraktif role="warga" laporanList={laporanList} loading={loading} isModeLapor={false} />
    </div>
  );
}
