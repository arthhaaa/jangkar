"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { X, Loader2, CheckCircle2, Eye } from "lucide-react";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { 
  ssr: false,
  loading: () => <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" size={40} /></div>
});

function toPublicFileUrl(value: any): string | null {
  if (value && typeof value === 'object') {
    return toPublicFileUrl(value.url_foto ?? value.url ?? value.file_url ?? value.path ?? value.file_path ?? value.foto ?? value.dokumentasi)
  }
  if (typeof value !== 'string' || !value.trim()) return null
  const path = value.trim()
  if (/^(https?:|data:|blob:)/i.test(path)) return path
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1'
  const base = apiBase.replace(/\/api(?:\/v\d+)?\/?$/i, '').replace(/\/$/, '')
  return `${base}/${path.replace(/^\/+/, '')}`
}

function collectReportPhotos(report: any): string[] {
  const values = [report?.fotos, report?.photos, report?.foto, report?.foto_url, report?.url_foto, report?.foto_laporan, report?.dokumentasi, report?.gambar, report?.lampiran_foto]
  const urls = values.flatMap((value) => {
    let parsed = value
    if (typeof parsed === 'string' && /^[\[{]/.test(parsed.trim())) {
      try { parsed = JSON.parse(parsed) } catch { /* gunakan sebagai path */ }
    }
    return (Array.isArray(parsed) ? parsed : [parsed]).map(toPublicFileUrl).filter(Boolean) as string[]
  })
  return Array.from(new Set(urls))
}

function getAssignmentPdf(report: any): string | null {
  const roots = [report, report?.feedback, report?.feedback_terakhir, report?.latest_feedback, report?.validasi, report?.status_terakhir].filter(Boolean)
  for (const root of roots) {
    const direct = [root.surat_tugas_url, root.url_surat_tugas, root.file_surat_tugas, root.surat_tugas]
      .map(toPublicFileUrl).find(Boolean)
    if (direct) return direct

    let attachments = root.lampiran ?? root.lampirans ?? root.attachments ?? root.media
    if (typeof attachments === 'string' && /^[\[{]/.test(attachments.trim())) {
      try { attachments = JSON.parse(attachments) } catch { attachments = [attachments] }
    }
    const list = Array.isArray(attachments) ? attachments : attachments ? [attachments] : []
    const pdf = list.find((file: any) => {
      const url = typeof file === 'string' ? file : file?.url ?? file?.file_url ?? file?.path ?? file?.file_path ?? file?.nama_file
      const mime = String(file?.mime_type ?? file?.mime ?? file?.type ?? '').toLowerCase()
      return mime.includes('pdf') || String(url ?? '').toLowerCase().split('?')[0].endsWith('.pdf')
    })
    const pdfUrl = toPublicFileUrl(pdf)
    if (pdfUrl) return pdfUrl
  }
  return null
}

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
        if (!resLaporan.ok) {
          const errorData = await resLaporan.json().catch(() => null);
          throw new Error(errorData?.message || `Gagal mengambil data laporan (${resLaporan.status})`);
        }
        const dataLaporan = await resLaporan.json();

        // 2. Ambil data survei yang sudah diinput
        const resSurvei = await fetch('/api/petugas-laporan?cek_survei=true');
        let dataSurvei = [];
        if (resSurvei.ok) {
          const jsonSurvei = await resSurvei.json();
          dataSurvei = jsonSurvei.data?.data || jsonSurvei.data || jsonSurvei;
        }

        const resUser = await fetch('/api/auth/me', { cache: 'no-store' });
        const userJson = resUser.ok ? await resUser.json() : null;
        const currentUser = userJson?.data?.user ?? userJson?.data ?? userJson?.user;
        const currentUserId = currentUser?.id == null ? '' : String(currentUser.id);

        const normalizePetugasIds = (value: any): string[] => {
          if (value == null) return [];
          if (Array.isArray(value)) return value.flatMap(normalizePetugasIds);
          if (typeof value === 'object') {
            const id = value.id ?? value.id_user ?? value.user_id;
            return id == null ? [] : [String(id)];
          }
          if (typeof value === 'string') {
            const trimmed = value.trim();
            if (!trimmed) return [];
            if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
              try { return normalizePetugasIds(JSON.parse(trimmed)); } catch { /* plain string id */ }
            }
            return trimmed.split(',').map((id) => id.trim()).filter(Boolean);
          }
          return [String(value)];
        };

        const belongsToCurrentPetugas = (item: any) => {
          if (!currentUserId) return false;
          const assignedIds = [
            item.petugas_ids,
            item.assigned_petugas_ids,
            item.petugas_ditugaskan_ids,
            item.id_petugas,
            item.petugas,
          ].flatMap(normalizePetugasIds);
          return assignedIds.some((id) => id === currentUserId);
        };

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
              is_tugas_petugas: belongsToCurrentPetugas(item),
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

  const fotoLaporan = selectedLaporan ? collectReportPhotos(selectedLaporan) : [];
  const suratTugasUrl = selectedLaporan ? getAssignmentPdf(selectedLaporan) : null;

  const selectedStatus = String(
    selectedLaporan?.status_efektif || selectedLaporan?.status_pengaduan || selectedLaporan?.status || '',
  ).toLowerCase();
  const isLaporanDisetujui = ['sp03', 'diterima', 'disetujui', 'selesai', 'approved'].includes(selectedStatus);
  const selectedStatusLabel = isLaporanDisetujui
    ? 'Disetujui'
    : ['sp02', 'diproses', 'proses'].includes(selectedStatus)
      ? 'Sedang diproses'
      : ['sp04', 'ditolak', 'rejected'].includes(selectedStatus)
        ? 'Ditolak'
        : 'Menunggu validasi';

  // ✅ Fungsi untuk mengecek apakah laporan ini sudah disurvei
  const sudahDisurvei = (laporanId: string) => {
    return surveiList.some((s: any) => s.id_laporan === laporanId);
  };

  if (loading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" size={40} /></div>;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden', backgroundColor: '#f3f4f6' }}>
      <div style={{ position: 'absolute', zIndex: 900, top: 96, left: 16, display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderRadius: 10, background: '#fff', boxShadow: '0 4px 14px rgba(15,23,42,.16)', color: '#334155', fontSize: 12, fontWeight: 600 }}>
        <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#b91c1c', border: '1px solid white', boxShadow: '0 0 0 1px #b91c1c' }} />
        Titik merah: laporan yang ditugaskan kepada Anda
      </div>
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
              backgroundColor: isLaporanDisetujui ? '#ecfdf5' : '#fef3c7', 
              color: isLaporanDisetujui ? '#047857' : '#b45309', 
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase'
            }}>
              {selectedStatusLabel.toUpperCase()}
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

            <section style={{ padding: 12, border: '1px solid #e2e8f0', borderRadius: 10, background: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                <strong style={{ color: '#0f172a', fontSize: 13 }}>Dokumentasi laporan</strong>
                <span style={{ color: '#64748b', fontSize: 11 }}>{fotoLaporan.length} foto</span>
              </div>
              {fotoLaporan.length ? (
                <div style={{ display: 'grid', gridTemplateColumns: fotoLaporan.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr', gap: 8 }}>
                  {fotoLaporan.map((url, index) => (
                    <a key={`${url}-${index}`} href={url} target="_blank" rel="noopener noreferrer" title="Buka foto ukuran penuh" style={{ display: 'block', overflow: 'hidden', borderRadius: 8, border: '1px solid #cbd5e1', background: '#e2e8f0' }}>
                      <img src={url} alt={`Foto laporan ${index + 1}`} loading="lazy" style={{ display: 'block', width: '100%', height: fotoLaporan.length > 1 ? 132 : 210, objectFit: 'cover' }} />
                    </a>
                  ))}
                </div>
              ) : (
                <div style={{ minHeight: 110, display: 'grid', placeItems: 'center', border: '1px dashed #cbd5e1', borderRadius: 8, color: '#94a3b8', fontSize: 13 }}>
                  Belum ada foto dokumentasi pada laporan ini.
                </div>
              )}
              {selectedLaporan.deskripsi && <p style={{ margin: '9px 0 0', color: '#64748b', fontSize: 12, lineHeight: 1.5 }}>{selectedLaporan.deskripsi}</p>}
            </section>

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

            {isLaporanDisetujui ? (
              <>
              <div style={{ display: 'flex', gap: '12px', marginTop: '10px', alignItems: 'stretch' }}>
                {suratTugasUrl ? <a href={suratTugasUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 16px', textDecoration: 'none', color: '#991b1b', boxShadow: '0 1px 3px rgba(0,0,0,.1)', minWidth: 100 }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                  <span style={{ marginTop: 4, fontSize: 11, fontWeight: 750 }}>Buka Surat Tugas</span>
                  <span style={{ marginTop: 2, fontSize: 10, color: '#64748b' }}>PDF / dokumen</span>
                </a> : <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minWidth: 110, padding: 10, border: '1px dashed #cbd5e1', borderRadius: 8, color: '#64748b', fontSize: 11, textAlign: 'center' }}>Surat tugas belum tersedia</div>}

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
              {suratTugasUrl && (
                <details style={{ marginTop: 10, border: '1px solid #e2e8f0', borderRadius: 9, background: '#fff' }}>
                  <summary style={{ padding: '11px 13px', color: '#334155', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Pratinjau surat tugas</summary>
                  <iframe src={suratTugasUrl} title="Pratinjau surat tugas admin" style={{ display: 'block', width: '100%', height: 380, border: 0, borderTop: '1px solid #e2e8f0' }} />
                </details>
              )}
              </>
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
