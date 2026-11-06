"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { X, Loader2, CheckCircle2, Eye } from "lucide-react";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { 
  ssr: false,
  loading: () => <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" size={40} /></div>
});

export default function PetugasLapanganPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [surveiList, setSurveiList] = useState<any[]>([]); // ✅ State untuk daftar survei
  const [selectedLaporan, setSelectedLaporan] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Ambil data laporan (titik peta)
        const resLaporan = await fetch('/api/petugas-laporan');
        if (!resLaporan.ok) throw new Error("Gagal mengambil data laporan");
        const dataLaporan = await resLaporan.json();

        // 2. Ambil data survei yang sudah diinput
        const resSurvei = await fetch('/api/petugas-laporan?cek_survei=true');
        let dataSurvei = [];
        if (resSurvei.ok) {
          const jsonSurvei = await resSurvei.json();
          dataSurvei = jsonSurvei.data?.data || jsonSurvei.data || jsonSurvei;
        }

        // 3. Proses data laporan
        const mapData = (obj: any, jenis: string) => {
          const arr = obj?.data || obj;
          if (!Array.isArray(arr)) return [];
          return arr.map((item: any) => {
            let coords = item.lokasi_parsed?.coordinates || item.koordinat || item.lokasi?.coordinates || item.lokasi;
            if (coords && typeof coords === 'object' && !Array.isArray(coords) && coords.coordinates) {
              coords = coords.coordinates;
            }
            return {
              ...item,
              jenis_laporan: jenis,
              koordinat: Array.isArray(coords) && coords.length >= 2 ? coords : null
            };
          }).filter((i: any) => i.koordinat !== null);
        };

        setLaporanList([
          ...mapData(dataLaporan.kekeringan, 'kekeringan'),
          ...mapData(dataLaporan.droping, 'droping'),
          ...mapData(dataLaporan.geolistrik, 'geolistrik')
        ]);

        setSurveiList(Array.isArray(dataSurvei) ? dataSurvei : []);

      } catch (error) {
        console.error("Gagal mengambil data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getFotoUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://127.0.0.1:8000';
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  // ✅ Fungsi untuk mengecek apakah laporan ini sudah disurvei
  const sudahDisurvei = (laporanId: string) => {
    return surveiList.some((s: any) => s.id_laporan === laporanId);
  };

  if (loading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" size={40} /></div>;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden', backgroundColor: '#f3f4f6' }}>
      
      <PetaInteraktif 
        role="petugas" 
        laporanList={laporanList} 
        onMarkerClick={(laporan) => setSelectedLaporan(laporan)} 
        isModeLapor={false}
      />

      {/* PANEL DETAIL PETUGAS */}
      {selectedLaporan && (
        <div style={{ 
          position: 'absolute', top: '90px', right: '20px', zIndex: 1000, 
          width: '100%', maxWidth: '420px', backgroundColor: '#ffffff', 
          borderRadius: '12px', boxShadow: '0 12px 35px rgba(0,0,0,0.15)', 
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          border: '1px solid #e2e8f0'
        }}>
          
          <div style={{ backgroundColor: '#ffffff', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 'bold', color: '#0f172a' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ef4444' }}></div>
              #{selectedLaporan.id ? selectedLaporan.id.substring(0, 8).toUpperCase() : 'LPR-0000'}
            </div>
            <div style={{ 
              backgroundColor: selectedLaporan.status_efektif === 'diterima' ? '#ecfdf5' : '#fef3c7', 
              color: selectedLaporan.status_efektif === 'diterima' ? '#047857' : '#b45309', 
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase'
            }}>
              {selectedLaporan.status_efektif === 'diterima' ? 'DITERIMA' : 'MENUNGGU VALIDASI'}
            </div>
            <button onClick={() => setSelectedLaporan(null)} style={{ position: 'absolute', top: '60px', right: '20px', background: 'rgba(255,255,255,0.8)', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: '50%', zIndex: 10 }}>
              <X size={20} color="#64748b" />
            </button>
          </div>
          
          <div style={{ padding: '0 20px 20px 20px', display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '75vh', overflowY: 'auto' }}>
            
            <div style={{ borderBottom: '1px dashed #cbd5e1', paddingBottom: '12px' }}>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', color: '#0f172a', fontWeight: 500 }}>
                {selectedLaporan.alamat_lokasi ? selectedLaporan.alamat_lokasi.split(',')[0] : "Lokasi Tidak Diketahui"}
              </h2>
              <p style={{ margin: 0, fontSize: '14px', color: '#2563eb', fontWeight: 500 }}>
                {selectedLaporan.alamat_lokasi || "Alamat tidak tersedia"}
              </p>
            </div>

            {selectedLaporan.fotos && selectedLaporan.fotos.length > 0 ? (
              <div style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                <img src={getFotoUrl(selectedLaporan.fotos[0].url_foto)} alt="Foto Laporan" style={{ width: '100%', height: '180px', objectFit: 'cover', display: 'block' }} />
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff', padding: '8px 12px', fontSize: '12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Dokumentasi Lapangan: {selectedLaporan.deskripsi}
                </div>
              </div>
            ) : (
              <div style={{ height: '180px', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', color: '#94a3b8', fontSize: '14px' }}>
                Tidak ada foto
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', borderBottom: '1px dashed #cbd5e1', paddingBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Pelapor:</div>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#0f172a' }}>{selectedLaporan.nama_pelapor || "-"}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Kontak:</div>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#2563eb' }}>{selectedLaporan.kontak_pelapor || "-"}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
              {selectedLaporan.koordinat ? `Jl. ${selectedLaporan.alamat_lokasi?.split(',')[0] || ''} (${selectedLaporan.koordinat[1].toFixed(4)}, ${selectedLaporan.koordinat[0].toFixed(4)})` : "Koordinat tidak tersedia"}
            </div>

            {selectedLaporan.status_efektif === 'diterima' ? (
              <div style={{ display: 'flex', gap: '12px', marginTop: '10px', alignItems: 'stretch' }}>
                <a 
                  href={selectedLaporan.surat_tugas_url || "#"} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ 
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
                    backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', 
                    padding: '8px 16px', textDecoration: 'none', color: '#0f172a', 
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)', cursor: selectedLaporan.surat_tugas_url ? 'pointer' : 'not-allowed',
                    minWidth: '90px'
                  }}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', marginTop: '4px' }}>Surat Tugas</span>
                </a>

                {/* ✅ TOMBOL DINAMIS: Cek apakah sudah disurvei */}
                {sudahDisurvei(selectedLaporan.id) ? (
                   <Link 
                    href={`/dashboard/petugas/survei/laporan?laporan_id=${selectedLaporan.id}`}
                    style={{ 
                      flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px',
                      backgroundColor: '#eff6ff', color: '#2563eb', padding: '12px', border: '1px solid #bfdbfe',
                      borderRadius: '8px', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold'
                    }}
                  >
                    <Eye size={18} /> LIHAT HASIL SURVEI
                  </Link>
                ) : (
                  <Link 
                    href={`/dashboard/petugas/survei/laporan?laporan_id=${selectedLaporan.id}`}
                    style={{ 
                      flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', 
                      backgroundColor: '#0f172a', color: '#ffffff', padding: '12px', 
                      borderRadius: '8px', textDecoration: 'none', fontSize: '14px', 
                      fontWeight: 'bold', boxShadow: '0 4px 6px rgba(15, 23, 42, 0.3)'
                    }}
                  >
                    BUAT HASIL SURVEI
                  </Link>
                )}
              </div>
            ) : (
              <div style={{ 
                marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', 
                padding: '12px', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold',
                backgroundColor: '#fef3c7', color: '#b45309'
              }}>
                Menunggu verifikasi dari Admin.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}