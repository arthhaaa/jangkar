"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { REPORTS_UPDATED_EVENT, REPORTS_UPDATED_STORAGE_KEY } from "@/lib/report-events";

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
    void fetchLaporan();
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void fetchLaporan();
    }, 10000);
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') void fetchLaporan(); };
    const refreshFromStorage = (event: StorageEvent) => { if (event.key === REPORTS_UPDATED_STORAGE_KEY) void fetchLaporan(); };
    window.addEventListener('focus', fetchLaporan);
    window.addEventListener(REPORTS_UPDATED_EVENT, fetchLaporan);
    window.addEventListener('storage', refreshFromStorage);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', fetchLaporan);
      window.removeEventListener(REPORTS_UPDATED_EVENT, fetchLaporan);
      window.removeEventListener('storage', refreshFromStorage);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <PetaInteraktif role="warga" laporanList={laporanList} loading={loading} isModeLapor={false} />
    </div>
  );
}
