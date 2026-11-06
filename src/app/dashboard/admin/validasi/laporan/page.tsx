"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { X, Loader2, UploadCloud, CheckCircle2, ClipboardList } from "lucide-react";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { 
  ssr: false,
  loading: () => <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" size={40} /></div>
});

export default function AdminLaporanPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [selectedLaporan, setSelectedLaporan] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  
  // State untuk form
  const [pesanFeedback, setPesanFeedback] = useState("");
  const [fileSurat, setFileSurat] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchAllLaporan = async () => {
      try {
        const res = await fetch('/api/admin-laporan');
        if (!res.ok) throw new Error("Gagal mengambil data");
        
        const data = await res.json();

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
          ...mapData(data.kekeringan, 'kekeringan'),
          ...mapData(data.droping, 'droping'),
          ...mapData(data.geolistrik, 'geolistrik')
        ]);
      } catch (error) {
        console.error("Gagal mengambil data laporan:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAllLaporan();
  }, []);

  const getFotoUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://127.0.0.1:8000';
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  const handleValidasi = async (status: 'diterima' | 'ditolak') => {
    if (!selectedLaporan) return;
    
    if (status === 'diterima' && !fileSurat) {
      alert("Wajib mengunggah Surat Tugas untuk menerima laporan ini!");
      return;
    }
    if (status === 'ditolak' && !pesanFeedback) {
      alert("Wajib memberikan catatan alasan penolakan!");
      return;
    }

    setIsSubmitting(true);
    
    try {
      const formData = new FormData();
      formData.append('jenis_laporan', selectedLaporan.jenis_laporan);
      formData.append('laporan_id', selectedLaporan.id);
      formData.append('jenis_feedback', status);
      formData.append('pesan_feedback', pesanFeedback || 'Laporan ditolak.');
      if (fileSurat) {
        formData.append('surat_tugas', fileSurat);
      }

      // ✅ Memanggil Jembatan API Validasi
      const res = await fetch('/api/admin-validasi', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal mengirim validasi");

      alert(`Laporan berhasil di-${status}!`);
      setSelectedLaporan(null);
      setPesanFeedback("");
      setFileSurat(null);
      window.location.reload(); // Refresh halaman agar titik peta terupdate
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Terjadi kesalahan saat memvalidasi laporan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" size={40} /></div>;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden', backgroundColor: '#f3f4f6' }}>
      
      {/* Peta Interaktif Admin */}
      <PetaInteraktif 
        role="admin" 
        laporanList={laporanList} 
        onMarkerClick={(laporan) => {
          setSelectedLaporan(laporan);
          setPesanFeedback("");
          setFileSurat(null);
        }} 
        isModeLapor={false}
      />

      {/* PANEL VALIDASI ADMIN */}
      {selectedLaporan && (
        <div style={{ 
          position: 'absolute', top: '90px', right: '20px', zIndex: 1000, 
          width: '100%', maxWidth: '420px', backgroundColor: '#ffffff', 
          borderRadius: '12px', boxShadow: '0 12px 35px rgba(0,0,0,0.15)', 
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          border: '1px solid #e2e8f0'
        }}>
          
          {/* Header Panel */}
          <div style={{ backgroundColor: '#ffffff', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 'bold', color: '#0f172a' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ef4444' }}></div>
              #{selectedLaporan.id ? selectedLaporan.id.substring(0, 8).toUpperCase() : 'LPR-0000'}
            </div>
            <div style={{ 
              backgroundColor: selectedLaporan.status_efektif === 'diterima' ? '#ecfdf5' : selectedLaporan.status_efektif === 'ditolak' ? '#fef2f2' : '#fef3c7', 
              color: selectedLaporan.status_efektif === 'diterima' ? '#047857' : selectedLaporan.status_efektif === 'ditolak' ? '#b91c1c' : '#b45309', 
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase'
            }}>
              {selectedLaporan.status_efektif === 'diterima' ? 'DITERIMA' : selectedLaporan.status_efektif === 'ditolak' ? 'DITOLAK' : 'MENUNGGU VALIDASI'}
            </div>
            <button onClick={() => setSelectedLaporan(null)} style={{ position: 'absolute', top: '60px', right: '20px', background: 'rgba(255,255,255,0.8)', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: '50%', zIndex: 10 }}>
              <X size={20} color="#64748b" />
            </button>
          </div>
          
          {/* Body Panel */}
          <div style={{ padding: '0 20px 20px 20px', display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '75vh', overflowY: 'auto' }}>
            
            {/* Info Alamat */}
            <div style={{ borderBottom: '1px dashed #cbd5e1', paddingBottom: '12px' }}>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', color: '#0f172a', fontWeight: 500 }}>
                {selectedLaporan.alamat_lokasi ? selectedLaporan.alamat_lokasi.split(',')[0] : "Lokasi Tidak Diketahui"}
              </h2>
              <p style={{ margin: 0, fontSize: '14px', color: '#2563eb', fontWeight: 500 }}>
                {selectedLaporan.alamat_lokasi || "Alamat tidak tersedia"}
              </p>
            </div>

            {/* Foto Laporan */}
            {selectedLaporan.fotos && selectedLaporan.fotos.length > 0 ? (
              <div style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                <img src={getFotoUrl(selectedLaporan.fotos[0].url_foto)} alt="Foto Laporan" style={{ width: '100%', height: '180px', objectFit: 'cover', display: 'block' }} />
              </div>
            ) : (
              <div style={{ height: '180px', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', color: '#94a3b8', fontSize: '14px' }}>Tidak ada foto</div>
            )}

            {/* Info Pelapor */}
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

            {/* LOGIKA FORM / TOMBOL AKSI */}
            {(selectedLaporan.status_efektif === 'menunggu' || !selectedLaporan.status_efektif) ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px', display: 'block' }}>
                    Catatan Validasi / Alasan Penolakan
                  </label>
                  <textarea 
                    value={pesanFeedback}
                    onChange={(e) => setPesanFeedback(e.target.value)}
                    placeholder="Berikan instruksi untuk petugas atau alasan penolakan..."
                    style={{ width: '100%', fontSize: '13px', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none', backgroundColor: '#f8fafc', resize: 'vertical' }}
                    rows={2}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px', display: 'block' }}>
                    Upload Surat Tugas (Wajib Jika Diterima)
                  </label>
                  <input 
                    type="file" 
                    accept=".pdf,image/*"
                    ref={fileInputRef}
                    onChange={(e) => setFileSurat(e.target.files?.[0] || null)}
                    style={{ display: 'none' }} 
                  />
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    style={{ 
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', 
                      padding: '12px', border: '2px dashed #cbd5e1', borderRadius: '8px', 
                      cursor: 'pointer', backgroundColor: fileSurat ? '#eff6ff' : '#f8fafc',
                      color: fileSurat ? '#1d4ed8' : '#64748b', fontSize: '13px', fontWeight: 500
                    }}
                  >
                    <UploadCloud size={18} />
                    {fileSurat ? fileSurat.name : "Pilih File PDF / Gambar"}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                  <button 
                    onClick={() => handleValidasi('ditolak')}
                    disabled={isSubmitting}
                    style={{ flex: 1, backgroundColor: '#b91c1c', color: '#ffffff', padding: '10px', borderRadius: '6px', border: 'none', fontWeight: 'bold', fontSize: '14px', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                  >
                    DITOLAK
                  </button>
                  <button 
                    onClick={() => handleValidasi('diterima')}
                    disabled={isSubmitting}
                    style={{ flex: 1, backgroundColor: '#0d9488', color: '#ffffff', padding: '10px', borderRadius: '6px', border: 'none', fontWeight: 'bold', fontSize: '14px', cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                  >
                    {isSubmitting ? 'MEMPROSES...' : 'DITERIMA'}
                  </button>
                </div>
              </div>
            ) : selectedLaporan.status_efektif === 'diterima' ? (
              
              /* ✅ TAMPILAN JIKA LAPORAN SUDAH DITERIMA */
              <div style={{ 
                marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '12px',
                padding: '16px', borderRadius: '8px', backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#047857', fontSize: '14px', fontWeight: 'bold' }}>
                  <CheckCircle2 size={18} /> Laporan Telah Diterima
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: '#065f46', lineHeight: 1.5 }}>
                  Surat tugas telah diterbitkan. Petugas akan segera melakukan survei lapangan di lokasi ini.
                </p>
                
                {/* Tombol Navigasi ke Rekap Survei */}
                <Link 
                  href={`/dashboard/admin/rekap-survey/lapangan`}
                  style={{ 
                    display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px',
                    backgroundColor: '#2563eb', color: '#ffffff', padding: '12px', 
                    borderRadius: '6px', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold',
                    boxShadow: '0 4px 6px rgba(37, 99, 235, 0.2)'
                  }}
                >
                  <ClipboardList size={18} /> Lihat Hasil Survei Petugas
                </Link>
              </div>
            ) : (
              
              /* TAMPILAN JIKA DITOLAK */
              <div style={{ 
                marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px',
                padding: '12px', borderRadius: '6px', fontSize: '14px', fontWeight: 'bold',
                backgroundColor: '#fef2f2', color: '#b91c1c'
              }}>
                <div style={{ textAlign: 'center' }}>Laporan Telah Ditolak</div>
                {selectedLaporan.feedback && (
                   <div style={{ fontSize: '12px', fontWeight: 'normal', backgroundColor: '#fff', padding: '8px', borderRadius: '4px', color: '#333' }}>
                     <b>Alasan:</b> {selectedLaporan.feedback?.pesan_feedback || "Tidak ada catatan."}
                   </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}