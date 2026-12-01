"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { 
  Calendar, AlertTriangle, ClipboardCheck, CheckCircle2, 
  MapPin, Eye, X
} from "lucide-react";
import dynamic from "next/dynamic";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { 
  ssr: false,
  loading: () => <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Memuat Peta...</div>
});

const getSurveyType = (survey: any) => {
  const value = [survey.jenis_survei, survey.jenis_laporan, survey.jenis, survey.tipe, survey.laporan?.jenis_laporan, survey.laporan?.jenis, survey.laporan?.jenis_pengajuan, survey.tujuan_droping, survey.id_laporan]
    .filter(Boolean).join(" ").toLowerCase();
  if (value.includes("geo")) return "geolistrik";
  if (value.includes("drop") || value.includes("air")) return "droping";
  return "kekeringan";
};

const surveiTypeLabel = (type?: string) => type === "droping" ? "Dropping Air" : type === "geolistrik" ? "Geolistrik" : "Kekeringan";

const getArray = (json: any) => {
  if (Array.isArray(json?.data?.data)) return json.data.data;
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json)) return json;
  return [];
};

export default function AdminRekapSurveyPage() {
  return <Suspense fallback={<div style={{ padding: 50, textAlign: "center" }}>Memuat daftar survei...</div>}><AdminRekapSurveyContent /></Suspense>;
}

function AdminRekapSurveyContent() {
  const searchParams = useSearchParams();
  const activeFilter = ["kekeringan", "droping", "geolistrik"].includes(searchParams.get("jenis") || "") ? searchParams.get("jenis")! : "semua";
  const [surveiList, setSurveiList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSurvei, setSelectedSurvei] = useState<any | null>(null); // State untuk Modal

  // ✅ Fungsi Helper untuk memformat URL Foto
  const getFotoUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1';
    const baseUrl = configuredApiUrl.replace(/\/api(?:\/v\d+)?\/?$/i, '').replace(/\/$/, '');
    return `${baseUrl}/${url.replace(/^\/+/, '')}`;
  };

  useEffect(() => {
    const fetchSurvei = async () => {
      try {
        const [lapanganResponse, geolistrikResponse] = await Promise.all([
          fetch('/api/admin-survei-lapangan', { cache: 'no-store' }),
          fetch('/api/admin-survei-geolistrik', { cache: 'no-store' }).catch(() => null),
        ]);
        if (!lapanganResponse.ok) throw new Error("Gagal mengambil data survei lapangan.");
        const lapanganJson = await lapanganResponse.json();
        const lapanganSurveys = getArray(lapanganJson).map((survey: any) => ({ ...survey, jenis_survei: getSurveyType(survey) }));
        let geolistrikSurveys: any[] = [];
        if (geolistrikResponse?.ok) geolistrikSurveys = getArray(await geolistrikResponse.json()).map((survey: any) => ({ ...survey, jenis_survei: "geolistrik" }));
        const combined = [...lapanganSurveys, ...geolistrikSurveys];
        const unique = new Map(combined.map((survey: any) => [`${survey.jenis_survei}:${survey.id}`, survey]));
        setSurveiList(Array.from(unique.values()));
      } catch (error) {
        console.error("Gagal fetch:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSurvei();
  }, []);

  const filteredSurveiList = useMemo(() => activeFilter === "semua" ? surveiList : surveiList.filter((survey) => survey.jenis_survei === activeFilter), [activeFilter, surveiList]);

  const handleValidasi = (id: string, status: 'valid' | 'tidak_valid') => {
    alert(`Survei ID ${id} telah di-${status === 'valid' ? 'Validasi (Sah)' : 'Tolak (Tidak Valid)'}`);
    // Di sini nanti panggil API untuk update status validasi survei
    // setSelectedSurvei(null); // Tutup modal setelah validasi (jika perlu)
  };

  if (loading) return <div style={{ padding: '50px', textAlign: 'center' }}>Memuat Data Survei...</div>;

  return (
    <div style={{ padding: '30px', backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        <div style={{ marginBottom: '20px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>Hasil Survei Lapangan</h1>
          <p style={{ color: '#64748b', marginTop: '5px' }}>Pantau hasil survei kekeringan, dropping air, dan geolistrik dari petugas.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
            {[
              { label: 'Semua', value: 'semua', href: '/dashboard/admin/rekap-survey/lapangan' },
              { label: 'Kekeringan', value: 'kekeringan', href: '?jenis=kekeringan' },
              { label: 'Dropping Air', value: 'droping', href: '?jenis=droping' },
              { label: 'Geolistrik', value: 'geolistrik', href: '?jenis=geolistrik' },
            ].map((filter) => <Link key={filter.value} href={filter.href} style={{ padding: '8px 13px', borderRadius: 999, background: activeFilter === filter.value ? '#b91c1c' : '#fff', color: activeFilter === filter.value ? '#fff' : '#475569', border: `1px solid ${activeFilter === filter.value ? '#b91c1c' : '#e2e8f0'}`, textDecoration: 'none', fontSize: 12, fontWeight: 700 }}>{filter.label}</Link>)}
            <span style={{ alignSelf: 'center', marginLeft: 4, color: '#64748b', fontSize: 12 }}>{filteredSurveiList.length} hasil</span>
          </div>
        </div>

        {filteredSurveiList.length === 0 ? (
          <div style={{ padding: '40px', backgroundColor: '#fff', borderRadius: '12px', textAlign: 'center', border: '1px dashed #cbd5e1' }}>
            Belum ada data survei lapangan yang masuk.
          </div>
        ) : (
          <div style={{ backgroundColor: '#fff', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>ID Laporan</th>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Tanggal Survei</th>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Jenis</th>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Kondisi</th>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Ringkasan Hasil</th>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569', textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSurveiList.map((survei: any) => (
                    <tr key={survei.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '16px', fontSize: '12px', color: '#334155', fontFamily: 'monospace', overflowWrap: 'anywhere' }}>{survei.id_laporan ?? survei.laporan_id ?? survei.laporan?.id ?? '-'}</td>
                      <td style={{ padding: '16px', fontSize: '14px', color: '#0f172a' }}>
                        <div style={{ fontWeight: 'bold' }}>{survei.tanggal_survei ? new Date(survei.tanggal_survei).toLocaleDateString('id-ID') : '-'}</div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>{survei.created_at ? new Date(survei.created_at).toLocaleTimeString('id-ID') + ' WIB' : ''}</div>
                      </td>
                      <td style={{ padding: '16px', fontSize: '13px', color: '#334155', textTransform: 'capitalize' }}>{survei.jenis_survei === 'droping' ? 'Dropping Air' : survei.jenis_survei}</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{ display: 'inline-block', backgroundColor: '#fca5a5', color: '#7f1d1d', fontSize: '11px', fontWeight: 'bold', padding: '4px 8px', borderRadius: '4px' }}>
                          {survei.kondisi_kekeringan || survei.kondisi || survei.status || '-'}
                        </span>
                      </td>
                      <td style={{ padding: '16px', fontSize: '13px', color: '#334155' }}>
                        {survei.hasil_survei ? survei.hasil_survei.substring(0, 60) + '...' : '-'}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'center' }}>
                        <button 
                          onClick={() => setSelectedSurvei(survei)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#eff6ff', color: '#2563eb', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}
                        >
                          <Eye size={16} /> Lihat Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ✅ MODAL POP-UP UNTUK DETAIL SURVEI */}
      {selectedSurvei && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', backgroundColor: '#fff', borderRadius: '12px', width: '100%', maxWidth: '900px', maxHeight: '90vh', overflow: 'hidden', position: 'relative', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            
            {/* Tombol Close Modal */}
            {/* Header Modal */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, padding: '20px 24px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', flexShrink: 0 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#0f172a' }}>Detail Hasil Survei</h2>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>ID Survei: {selectedSurvei.id}</p>
              </div>
              <button type="button" aria-label="Tutup detail survei" title="Tutup detail" onClick={() => setSelectedSurvei(null)} style={{ display: 'grid', placeItems: 'center', width: 38, height: 38, flexShrink: 0, backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: 10, padding: 0, cursor: 'pointer' }}>
                <X size={21} />
              </button>
            </div>

            {/* Konten Modal (Grid 2 Kolom) */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
              
              {/* KIRI */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <div style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                    <Calendar size={16} /> Waktu Survei
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f172a' }}>
                    {selectedSurvei.tanggal_survei ? new Date(selectedSurvei.tanggal_survei).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : '-'}
                  </div>
                </div>

                <div style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '8px', backgroundColor: '#fff7ed' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ea580c', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                    <AlertTriangle size={16} /> Kondisi {surveiTypeLabel(selectedSurvei.jenis_survei)}
                  </div>
                  <span style={{ display: 'inline-block', backgroundColor: '#fca5a5', color: '#7f1d1d', fontSize: '12px', fontWeight: 'bold', padding: '4px 12px', borderRadius: '4px' }}>
                    {selectedSurvei.kondisi_kekeringan || selectedSurvei.kondisi_droping || selectedSurvei.kondisi || selectedSurvei.status || '-'}
                  </span>
                </div>

                <div style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                    <ClipboardCheck size={16} /> Hasil Survei Lapangan
                  </div>
                  <p style={{ fontSize: '14px', color: '#334155', margin: 0, lineHeight: 1.6 }}>
                    {selectedSurvei.hasil_survei || selectedSurvei.hasil || selectedSurvei.deskripsi || 'Tidak ada catatan.'}
                  </p>
                </div>

                <div style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                    <CheckCircle2 size={16} /> Rekomendasi
                  </div>
                  <div style={{ fontSize: '14px', color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                    {selectedSurvei.rekomendasi || 'Tidak ada rekomendasi.'}
                  </div>
                </div>

              </div>

              {/* KANAN */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <div style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                    <CheckCircle2 size={16} /> Dokumentasi Foto
                  </div>
                  <div style={{ width: '100%', height: '240px', backgroundColor: '#e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                    {(selectedSurvei.dokumentasi_url || selectedSurvei.dokumentasi || selectedSurvei.foto) ? (
                      <img 
                        src={getFotoUrl(selectedSurvei.dokumentasi_url || selectedSurvei.dokumentasi || selectedSurvei.foto)}
                        alt="Dokumentasi" 
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                        onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x200?text=Foto+Tidak+Ditemukan'; }}
                      />
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', fontSize: '13px' }}>Tidak ada foto</div>
                    )}
                  </div>
                </div>

                <div style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                    <MapPin size={16} /> Titik Koordinat
                  </div>
                  <div style={{ width: '100%', height: '200px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                    {(() => {
                      let lat = null, lng = null;
                      if (selectedSurvei.lokasi_parsed && selectedSurvei.lokasi_parsed.coordinates) {
                        lng = selectedSurvei.lokasi_parsed.coordinates[0];
                        lat = selectedSurvei.lokasi_parsed.coordinates[1];
                      } else if (selectedSurvei.latitude && selectedSurvei.longitude) {
                        lat = parseFloat(selectedSurvei.latitude);
                        lng = parseFloat(selectedSurvei.longitude);
                      }
                      return lat && lng ? (
                        <PetaInteraktif role="admin" targetLocation={[lat, lng]} isModeLapor={true} />
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8' }}>Koordinat tidak valid</div>
                      );
                    })()}
                  </div>
                </div>
              </div>

            </div>

            {/* Footer Modal (Tombol Aksi) */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'flex-end', gap: '12px', flexShrink: 0 }}>
              <button onClick={() => setSelectedSurvei(null)} style={{ backgroundColor: '#e2e8f0', color: '#475569', border: 'none', padding: '10px 24px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                Tutup
              </button>
              <button onClick={() => handleValidasi(selectedSurvei.id, 'tidak_valid')} style={{ backgroundColor: '#b91c1c', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                TIDAK VALID
              </button>
              <button onClick={() => handleValidasi(selectedSurvei.id, 'valid')} style={{ backgroundColor: '#0d9488', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                VALID
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
