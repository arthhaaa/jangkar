"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { X, User, FileText, Image as ImageIcon, Loader2 } from "lucide-react";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { ssr: false });

export default function PetaWargaPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [selectedLaporan, setSelectedLaporan] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLaporan() {
      try {
        const res = await fetch('/api/warga-laporan');
        const data = await res.json();
        const mapData = (obj: any, jenis: string) => {
          const arr = obj?.data || obj; if (!Array.isArray(arr)) return [];
          return arr.map((item: any) => {
            let c = item.lokasi_parsed?.coordinates || item.koordinat || item.lokasi?.coordinates || item.lokasi;
            if (c && typeof c === 'object' && !Array.isArray(c) && c.coordinates) c = c.coordinates;
            return { ...item, jenis_laporan: jenis, koordinat: Array.isArray(c) && c.length >= 2 ? c : null };
          }).filter((i: any) => i.koordinat !== null);
        };
        setLaporanList([...mapData(data.kekeringan, 'kekeringan'), ...mapData(data.droping, 'droping'), ...mapData(data.geolistrik, 'geolistrik')]);
      } catch (error) { console.error(error) } finally { setLoading(false) }
    }
    fetchLaporan();
  }, []);

  const getFotoUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `http://127.0.0.1:8000${url.startsWith('/') ? '' : '/'}${url}`;
  };

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <PetaInteraktif role="warga" laporanList={laporanList} loading={loading} isModeLapor={false} onMarkerClick={setSelectedLaporan} />
      
      {/* PANEL WARGA */}
      {selectedLaporan && (
        <div style={{ position: 'absolute', top: '90px', right: '20px', zIndex: 1000, width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '16px', boxShadow: '0 12px 35px rgba(0,0,0,0.15)', padding: '20px' }}>
          <button onClick={() => setSelectedLaporan(null)} style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} color="#64748b" /></button>
          
          <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={20} color="#2563eb" /> Detail Laporan
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div><span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>PELAPOR</span><div style={{ fontSize: '14px', fontWeight: 500 }}><User size={14} className="inline mr-1" />{selectedLaporan.nama_pelapor || "-"}</div></div>
            <div><span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>DESKRIPSI</span><p style={{ margin: 0, fontSize: '14px', backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px' }}>{selectedLaporan.deskripsi}</p></div>
            {selectedLaporan.fotos?.length > 0 && (
               <div><span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}><ImageIcon size={12} className="inline mr-1" />FOTO</span>
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
                   {selectedLaporan.fotos.map((f: any, i: number) => <img key={i} src={getFotoUrl(f.url_foto)} style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '8px' }} />)}
                 </div>
               </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}