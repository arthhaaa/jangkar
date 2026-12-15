"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { REPORTS_UPDATED_EVENT, REPORTS_UPDATED_STORAGE_KEY } from "@/lib/report-events";
import { isApiRecord, type ApiRecord } from '@/lib/report-rows';

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { ssr: false });

export default function PetaWargaPage() {
  const [laporanList, setLaporanList] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let requestInFlight = false;
    async function fetchLaporan() {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const res = await fetch('/api/peta/laporan-daerah', { cache: 'no-store' });
        if (!res.ok) throw new Error(`Gagal mengambil laporan peta (${res.status})`);
        const data = await res.json();
        if (active) setLaporanList(Array.isArray(data?.laporan) ? data.laporan.filter(isApiRecord) : []);
      } catch (error) { console.error(error) } finally { requestInFlight = false; if (active) setLoading(false) }
    }
    void fetchLaporan();
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void fetchLaporan();
    }, 30000);
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') void fetchLaporan(); };
    const refreshFromStorage = (event: StorageEvent) => { if (event.key === REPORTS_UPDATED_STORAGE_KEY) void fetchLaporan(); };
    window.addEventListener('focus', fetchLaporan);
    window.addEventListener(REPORTS_UPDATED_EVENT, fetchLaporan);
    window.addEventListener('storage', refreshFromStorage);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', fetchLaporan);
      window.removeEventListener(REPORTS_UPDATED_EVENT, fetchLaporan);
      window.removeEventListener('storage', refreshFromStorage);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <PetaInteraktif role="warga" laporanList={laporanList} loading={loading} isModeLapor={false} />
    </div>
  );
}
