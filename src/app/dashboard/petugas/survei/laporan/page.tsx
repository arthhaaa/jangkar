"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Save, X, UploadCloud, MapPin, Loader2 } from "lucide-react";
import dynamic from "next/dynamic";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { 
  ssr: false,
  loading: () => <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" /></div>
});

export default function FormHasilSurveiPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const laporan_id = searchParams.get("laporan_id");
  const jenis_laporan = searchParams.get("jenis_laporan") || "kekeringan";

  const [form, setForm] = useState({
    tanggal_survei: new Date().toISOString().split('T')[0],
    kondisi_kekeringan: "Kritis",
    hasil_survei: "",
    rekomendasi: "",
    latitude: "",
    longitude: "",
  });

  const [koordinatLaporan, setKoordinatLaporan] = useState<[number, number] | null>(null);
  const [loadingLaporan, setLoadingLaporan] = useState(true);
  
  const [foto, setFoto] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!laporan_id) {
      alert("ID Laporan tidak ditemukan! Silakan pilih dari halaman Peta.");
      router.push("/dashboard/petugas/survei");
      return;
    }

    const fetchLaporan = async () => {
      try {
        // ✅ Memanggil jembatan API petugas (Method GET) dengan parameter ID
        const res = await fetch(`/api/detail-laporan?id=${encodeURIComponent(laporan_id)}&jenis=${encodeURIComponent(jenis_laporan)}`);
        
        if (!res.ok) throw new Error("Gagal mengambil data laporan");
        
        const data = await res.json();
        const laporan = data.data || data;

        let coords = laporan.lokasi_parsed?.coordinates || laporan.lokasi?.coordinates || laporan.koordinat;
        
        if (Array.isArray(coords) && coords.length >= 2) {
          setForm(prev => ({
            ...prev,
            latitude: coords[1].toString(),
            longitude: coords[0].toString()
          }));
          setKoordinatLaporan([coords[1], coords[0]]); 
        }
      } catch (error) {
        console.error("Gagal:", error);
        alert("Gagal memuat data titik laporan.");
      } finally {
        setLoadingLaporan(false);
      }
    };

    fetchLaporan();
  }, [laporan_id, jenis_laporan, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const ambilLokasiSaya = () => {
    if (!navigator.geolocation) {
      alert("Browser tidak mendukung geolokasi.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toString();
        const lng = pos.coords.longitude.toString();
        setForm(prev => ({ ...prev, latitude: lat, longitude: lng }));
        setKoordinatLaporan([parseFloat(lat), parseFloat(lng)]);
      },
      (err) => alert("Gagal mengambil lokasi: " + err.message)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!foto) {
      alert("Wajib mengunggah foto dokumentasi!");
      return;
    }

    setIsLoading(true);

    try {
      const formData = new FormData();
      
      // ✅ Sesuaikan dengan field Swagger Laravel
      formData.append("id_laporan", laporan_id || "");
      formData.append("jenis_laporan", jenis_laporan);
      formData.append("tanggal_survei", form.tanggal_survei);
      formData.append("kondisi_kekeringan", form.kondisi_kekeringan);
      formData.append("hasil_survei", form.hasil_survei);
      formData.append("rekomendasi", form.rekomendasi);
      formData.append("dokumentasi", foto);

      // ✅ Format lokasi_parsed sesuai GeoJSON
      const koordinatObj = {
        type: "Point",
        coordinates: [parseFloat(form.longitude), parseFloat(form.latitude)] 
      };
      formData.append("lokasi_parsed", JSON.stringify(koordinatObj));

      // ✅ Tembak jembatan API petugas (Method POST)
      const res = await fetch('/api/petugas-laporan', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan berita acara");
      }

      alert("Berita Acara berhasil disimpan!");
      router.push("/dashboard/petugas/survei"); 
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Terjadi kesalahan saat menyimpan data.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ width: '100%', minHeight: '100vh', backgroundColor: '#f4f7f6', padding: '30px 20px' }}>
      
      <div style={{ maxWidth: '1100px', margin: '0 auto', backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
        
        {/* HEADER FORM */}
        <div style={{ padding: '20px 30px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>
              Formulir Berita Acara & Hasil Survei Lapangan
            </h1>
            {laporan_id && (
              <p style={{ fontSize: '13px', color: '#64748b', marginTop: '5px' }}>
                ID Laporan: <span style={{ color: '#2563eb', fontWeight: 'bold' }}>#{laporan_id.substring(0, 8).toUpperCase()}</span>
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" onClick={() => router.back()} style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#ef4444', color: '#fff', padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              <X size={16} /> Batalkan
            </button>
            <button type="button" onClick={handleSubmit} style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#3b82f6', color: '#fff', padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              <Save size={16} /> Simpan Draft
            </button>
          </div>
        </div>

        {/* ISI FORM */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '30px', padding: '30px' }}>
          
          {/* KOLOM KIRI */}
          <div>
            <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1e293b', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px' }}>
                Data & Catatan Teknis Survei
              </h2>
              
              <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Tanggal Survei *</label>
                <input type="date" name="tanggal_survei" value={form.tanggal_survei} onChange={handleChange} className="profile-input" style={{ width: '100%', backgroundColor: '#fff' }} required />
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Kondisi / Temuan Lapangan *</label>
                <div style={{ display: 'flex', gap: '15px', fontSize: '14px', color: '#334155' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <input type="radio" name="kondisi_kekeringan" value="Kritis" checked={form.kondisi_kekeringan === 'Kritis'} onChange={handleChange} /> Kritis / Kering
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <input type="radio" name="kondisi_kekeringan" value="Sedang" checked={form.kondisi_kekeringan === 'Sedang'} onChange={handleChange} /> Sedang / Debit Akut
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <input type="radio" name="kondisi_kekeringan" value="Ringan" checked={form.kondisi_kekeringan === 'Ringan'} onChange={handleChange} /> Ringan / Keruh
                  </label>
                </div>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Hasil Survei *</label>
                <textarea name="hasil_survei" value={form.hasil_survei} onChange={handleChange} rows={4} placeholder="Verifikasi faktual lapangan..." className="profile-input" style={{ width: '100%', resize: 'vertical', backgroundColor: '#fff' }} required />
              </div>

              <div>
                <label className="form-label">Rekomendasi *</label>
                <textarea name="rekomendasi" value={form.rekomendasi} onChange={handleChange} rows={4} placeholder="1. Distribusi air tangki..." className="profile-input" style={{ width: '100%', resize: 'vertical', backgroundColor: '#fff' }} required />
              </div>
            </div>
          </div>

          {/* KOLOM KANAN */}
          <div>
            {/* Bagian Dokumentasi */}
            <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1e293b', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px' }}>
                Dokumentasi *
              </h2>
              
              <div 
                onClick={() => fileInputRef.current?.click()}
                style={{ border: '2px dashed #cbd5e1', borderRadius: '8px', padding: '30px 20px', textAlign: 'center', backgroundColor: '#fff', cursor: 'pointer' }}
              >
                <input type="file" accept="image/*" ref={fileInputRef} onChange={(e) => setFoto(e.target.files?.[0] || null)} style={{ display: 'none' }} />
                <UploadCloud size={32} color="#3b82f6" style={{ margin: '0 auto 10px auto' }} />
                <p style={{ fontSize: '14px', fontWeight: 600, color: '#334155', margin: '0 0 5px 0' }}>
                  {foto ? foto.name : "Klik untuk Upload Foto Dokumentasi"}
                </p>
                <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Format JPG/PNG maksimal 5MB</p>
              </div>
            </div>

            {/* Bagian Peta & Lokasi */}
            <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1e293b', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px' }}>
                Lokasi Laporan (Otomatis)
              </h2>
              
              {/* Peta Mini */}
              <div style={{ width: '100%', height: '200px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #cbd5e1', marginBottom: '15px', backgroundColor: '#e2e8f0', position: 'relative' }}>
                {loadingLaporan ? (
                  <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                    <Loader2 className="animate-spin text-blue-600" />
                  </div>
                ) : koordinatLaporan ? (
                  <PetaInteraktif 
                    role="petugas" 
                    targetLocation={koordinatLaporan} 
                    isModeLapor={true}
                  />
                ) : (
                  <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '13px' }}>
                    Koordinat laporan tidak ditemukan.
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '12px' }}>Latitude</label>
                  <input type="text" name="latitude" value={form.latitude} onChange={handleChange} readOnly placeholder="-" className="profile-input" style={{ width: '100%', backgroundColor: '#e2e8f0', padding: '10px', cursor: 'not-allowed' }} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '12px' }}>Longitude</label>
                  <input type="text" name="longitude" value={form.longitude} onChange={handleChange} readOnly placeholder="-" className="profile-input" style={{ width: '100%', backgroundColor: '#e2e8f0', padding: '10px', cursor: 'not-allowed' }} />
                </div>
              </div>
              
              <button type="button" onClick={ambilLokasiSaya} style={{ marginTop: '15px', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', backgroundColor: '#1e293b', color: '#fff', padding: '10px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '14px' }}>
                <MapPin size={16} /> Gunakan GPS Saya Saat Ini
              </button>
            </div>
          </div>

        </div>

        {/* FOOTER FORM */}
        <div style={{ padding: '20px 30px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569' }}>
            <input type="checkbox" required style={{ width: '16px', height: '16px' }} />
            Saya menyatakan dengan sesungguhnya bahwa data pengukuran ini akurat.
          </label>
          <button onClick={handleSubmit} disabled={isLoading} style={{ backgroundColor: '#0d9488', color: '#fff', padding: '12px 32px', borderRadius: '8px', border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '14px', boxShadow: '0 4px 10px rgba(13, 148, 136, 0.3)' }}>
            {isLoading ? "MENYIMPAN..." : "KIRIM"}
          </button>
        </div>

      </div>
    </div>
  );
}
