"use client";

import { useState, useEffect } from "react";
import { 
  Calendar, AlertTriangle, ClipboardCheck, CheckCircle2, 
  MapPin, Eye, X
} from "lucide-react";
import dynamic from "next/dynamic";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { 
  ssr: false,
  loading: () => <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Memuat Peta...</div>
});

export default function AdminRekapSurveyPage() {
  const [surveiList, setSurveiList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSurvei, setSelectedSurvei] = useState<any | null>(null); // State untuk Modal

  // ✅ Fungsi Helper untuk memformat URL Foto
  const getFotoUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://127.0.0.1:8000';
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  useEffect(() => {
    const fetchSurvei = async () => {
      try {
        const res = await fetch('/api/admin-survei-lapangan');
        if (!res.ok) throw new Error("Gagal mengambil data");
        
        const json = await res.json();
        
        let arrayData = [];
        if (json.data && Array.isArray(json.data.data)) {
          arrayData = json.data.data;
        } else if (json.data && Array.isArray(json.data)) {
          arrayData = json.data;
        } else if (Array.isArray(json)) {
          arrayData = json;
        }

        setSurveiList(arrayData);
      } catch (error) {
        console.error("Gagal fetch:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSurvei();
  }, []);

  const handleValidasi = (id: string, status: 'valid' | 'tidak_valid') => {
    alert(`Survei ID ${id} telah di-${status === 'valid' ? 'Validasi (Sah)' : 'Tolak (Tidak Valid)'}`);
    // Di sini nanti panggil API untuk update status validasi survei
    // setSelectedSurvei(null); // Tutup modal setelah validasi (jika perlu)
  };

  if (loading) return <div style={{ padding: '50px', textAlign: 'center' }}>Memuat Data Survei...</div>;

  return (
    <div style={{ padding: '30px', backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        <div style={{ marginBottom: '25px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>Hasil Survei Lapangan</h1>
          <p style={{ color: '#64748b', marginTop: '5px' }}>Daftar hasil survei yang telah diinput oleh Petugas Lapangan.</p>
        </div>

        {surveiList.length === 0 ? (
          <div style={{ padding: '40px', backgroundColor: '#fff', borderRadius: '12px', textAlign: 'center', border: '1px dashed #cbd5e1' }}>
            Belum ada data survei lapangan yang masuk.
          </div>
        ) : (
          <div style={{ backgroundColor: '#fff', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Tanggal Survei</th>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Kondisi</th>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Ringkasan Hasil</th>
                    <th style={{ padding: '16px', fontSize: '13px', fontWeight: 'bold', color: '#475569', textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {surveiList.map((survei: any) => (
                    <tr key={survei.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '16px', fontSize: '14px', color: '#0f172a' }}>
                        <div style={{ fontWeight: 'bold' }}>{survei.tanggal_survei ? new Date(survei.tanggal_survei).toLocaleDateString('id-ID') : '-'}</div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>{survei.created_at ? new Date(survei.created_at).toLocaleTimeString('id-ID') + ' WIB' : ''}</div>
                      </td>
                      <td style={{ padding: '16px' }}>
                        <span style={{ display: 'inline-block', backgroundColor: '#fca5a5', color: '#7f1d1d', fontSize: '11px', fontWeight: 'bold', padding: '4px 8px', borderRadius: '4px' }}>
                          {survei.kondisi_kekeringan || 'Kritis'}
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
          <div style={{ backgroundColor: '#fff', borderRadius: '12px', width: '100%', maxWidth: '900px', maxHeight: '90vh', overflowY: 'auto', position: 'relative', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            
            {/* Tombol Close Modal */}
            <button 
              onClick={() => setSelectedSurvei(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', backgroundColor: '#f1f5f9', border: 'none', borderRadius: '50%', padding: '8px', cursor: 'pointer', zIndex: 10 }}
            >
              <X size={20} color="#64748b" />
            </button>

            {/* Header Modal */}
            <div style={{ padding: '24px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#0f172a' }}>Detail Hasil Survei</h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                ID Survei: {selectedSurvei.id}
              </p>
            </div>

            {/* Konten Modal (Grid 2 Kolom) */}
            <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
              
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
                    <AlertTriangle size={16} /> Kondisi Kekeringan
                  </div>
                  <span style={{ display: 'inline-block', backgroundColor: '#fca5a5', color: '#7f1d1d', fontSize: '12px', fontWeight: 'bold', padding: '4px 12px', borderRadius: '4px' }}>
                    {selectedSurvei.kondisi_kekeringan || 'Kritis'}
                  </span>
                </div>

                <div style={{ padding: '16px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2563eb', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>
                    <ClipboardCheck size={16} /> Hasil Survei Lapangan
                  </div>
                  <p style={{ fontSize: '14px', color: '#334155', margin: 0, lineHeight: 1.6 }}>
                    {selectedSurvei.hasil_survei || 'Tidak ada catatan.'}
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
                    {(selectedSurvei.dokumentasi || selectedSurvei.foto) ? (
                      <img 
                        src={getFotoUrl(selectedSurvei.dokumentasi || selectedSurvei.foto)} 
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
            <div style={{ padding: '20px 24px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'flex-end', gap: '12px', borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px' }}>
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