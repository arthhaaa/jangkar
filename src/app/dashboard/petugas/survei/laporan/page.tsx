"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { X, MapPin, Loader2, CheckCircle2, ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import ImageUploadField from "@/components/ImageUploadField";
import { showPopupNotification } from "@/lib/popup-notifications";
import { markSurveyTicketCompleted } from "@/lib/survey-session";
import { toApiErrorInfo } from '@/lib/api-error-info';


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
    kondisi_kekeringan: jenis_laporan === "geolistrik" ? "" : "Kritis",
    hasil_survei: "",
    hasil_geolistrik: "",
    rekomendasi: "",
    latitude: "",
    longitude: "",
  });

  const [koordinatLaporan, setKoordinatLaporan] = useState<[number, number] | null>(null);
  const [idLaporanSurvei, setIdLaporanSurvei] = useState(laporan_id || "");
  const [nomorTiket, setNomorTiket] = useState('');
  const [loadingLaporan, setLoadingLaporan] = useState(true);
  
  const [foto, setFoto] = useState<File | null>(null);
  const [fotoScan, setFotoScan] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const isGeolistrik = jenis_laporan === "geolistrik";

  useEffect(() => {
    if (!laporan_id) {
      showPopupNotification('error', "ID Laporan tidak ditemukan. Silakan pilih laporan dari halaman Peta.");
      router.push("/dashboard/petugas/survei");
      return;
    }

    const fetchLaporan = async () => {
      try {
        // ✅ Memanggil jembatan API petugas (Method GET) dengan parameter ID
        const res = await fetch(`/api/detail-laporan?id=${encodeURIComponent(laporan_id)}&jenis=${encodeURIComponent(jenis_laporan)}`);
        
        if (!res.ok) throw new Error("Gagal mengambil data laporan");
        
        const data = await res.json();
        const laporan = data?.data?.data ?? data?.data ?? data;
        const linkedId = laporan.id ?? laporan.id_laporan_geolistrik ?? laporan.laporan_id_geolistrik ?? laporan.laporan?.id_laporan_geolistrik ?? laporan.laporan?.id ?? laporan.id_laporan ?? laporan.laporan_id;
        if (linkedId != null) setIdLaporanSurvei(String(linkedId));
        const ticket = String(laporan.nomor_tiket ?? laporan.no_tiket ?? laporan.nomor_referensi ?? laporan.id ?? laporan.id_laporan ?? '');
        setNomorTiket(ticket);
        const status = String(laporan.status_efektif || laporan.status_laporan || laporan.status_pengaduan || laporan.status || '').trim().toLowerCase();
        const hasSurveyResult = Boolean(
          laporan.is_sudah_disurvei
          || laporan.latest_survei
          || laporan.latestSurvei
          || laporan.survei_terisi
          || laporan.surveis?.length
          || laporan.survei_lapangan?.length
          || ['dalam_survei', 'sp03', 'diterima', 'disetujui', 'approved', 'selesai'].includes(status)
        );
        if (hasSurveyResult) {
          markSurveyTicketCompleted(ticket || String(linkedId ?? laporan_id ?? ''));
          setAlreadyCompleted(true);
          setIsSubmitted(true);
          return;
        }

        const coords = laporan.lokasi_parsed?.coordinates || laporan.lokasi?.coordinates || laporan.koordinat;
        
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
        showPopupNotification('error', "Gagal memuat data titik laporan.");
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
      showPopupNotification('error', "Browser tidak mendukung geolokasi.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toString();
        const lng = pos.coords.longitude.toString();
        setForm(prev => ({ ...prev, latitude: lat, longitude: lng }));
        setKoordinatLaporan([parseFloat(lat), parseFloat(lng)]);
      },
      (err) => showPopupNotification('error', "Gagal mengambil lokasi: " + err.message)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isGeolistrik && !foto) {
      showPopupNotification('error', "Wajib mengunggah foto dokumentasi.");
      return;
    }
    if (isGeolistrik && !fotoScan) {
      showPopupNotification('error', "Wajib mengunggah foto scan hasil geolistrik.");
      return;
    }
    if (isGeolistrik && !form.hasil_survei.trim()) {
      showPopupNotification('error', "Isi catatan hasil survei.");
      return;
    }
    if (isGeolistrik && !form.hasil_geolistrik.trim()) {
      showPopupNotification('error', "Isi penjelasan rinci hasil geolistrik.");
      return;
    }

    setIsLoading(true);

    try {
      const formData = new FormData();
      
      formData.append("id_laporan", idLaporanSurvei || laporan_id || "");
      formData.append("jenis_laporan", jenis_laporan);
      if (isGeolistrik) formData.append("nomor_tiket", nomorTiket);
      formData.append("tanggal_survei", form.tanggal_survei);
      if (isGeolistrik) {
        formData.append("catatan_hasil", `Penjelasan hasil geolistrik:\n${form.hasil_geolistrik.trim()}\n\nCatatan hasil survei:\n${form.hasil_survei.trim()}`);
        if (fotoScan) formData.append("dokumentasi", fotoScan);
      } else {
        formData.append("kondisi_kekeringan", form.kondisi_kekeringan);
        formData.append("hasil_survei", form.hasil_survei);
        formData.append("rekomendasi", form.rekomendasi);
        if (foto) formData.append("dokumentasi", foto);
      }

      if (!isGeolistrik) {
        const koordinatObj = { type: "Point", coordinates: [parseFloat(form.longitude), parseFloat(form.latitude)] };
        formData.append("lokasi_parsed", JSON.stringify(koordinatObj));
      }

      // ✅ Tembak jembatan API petugas (Method POST)
      const res = await fetch('/api/petugas-laporan', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      
      if (!res.ok) {
        const validationMessages = Object.values(data?.errors || {}).flat().filter(Boolean).join(" ");
        if (res.status === 422 && (data.duplicate || /survei|survey/i.test(data.message || '') && /sudah|pernah|duplicate|exists|terisi|unik|already/i.test(data.message || ''))) {
          markSurveyTicketCompleted(nomorTiket || laporan_id || '');
          setAlreadyCompleted(true);
          setIsSubmitted(true);
          showPopupNotification('info', "Survei ini sudah dikirim oleh anggota tim. Laporan ditandai selesai dan tidak perlu dikirim ulang.");
          return;
        }
        if (res.status === 422) throw new Error(validationMessages || data.message || "Data survei tidak valid. Pastikan anggota tim belum mengirim survei untuk laporan ini.");
        throw new Error(data.message || "Gagal menyimpan berita acara");
      }

      showPopupNotification('success', "Berita acara berhasil disimpan.");
      markSurveyTicketCompleted(nomorTiket || laporan_id || '');
      setIsSubmitted(true);
    } catch (error) {
    const apiError = toApiErrorInfo(error);
      console.error(error);
      showPopupNotification('error', apiError.message || "Terjadi kesalahan saat menyimpan data.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div style={{ minHeight: 'calc(100vh - 80px)', display: 'grid', placeItems: 'center', padding: '32px 20px', background: '#f4f7f6' }}>
        <section style={{ width: 'min(100%, 560px)', boxSizing: 'border-box', padding: 'clamp(28px, 6vw, 48px)', border: '1px solid #dbeafe', borderRadius: 20, background: '#fff', boxShadow: '0 18px 50px rgba(15,23,42,.10)', textAlign: 'center' }}>
          <div style={{ width: 76, height: 76, margin: '0 auto 20px', display: 'grid', placeItems: 'center', borderRadius: '50%', background: alreadyCompleted ? '#dbeafe' : '#dcfce7', color: alreadyCompleted ? '#1d4ed8' : '#15803d' }}>
            <CheckCircle2 size={42} strokeWidth={2.2} />
          </div>
          <p style={{ margin: '0 0 8px', color: alreadyCompleted ? '#1d4ed8' : '#15803d', fontSize: 12, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase' }}>{alreadyCompleted ? 'Survei sudah dikerjakan' : 'Pengiriman berhasil'}</p>
          <h1 style={{ margin: '0 0 12px', color: '#0f172a', fontSize: 'clamp(22px, 4vw, 30px)', lineHeight: 1.25 }}>{alreadyCompleted ? 'Berita acara sudah tercatat' : 'Berita acara berhasil disimpan'}</h1>
          <p style={{ margin: '0 auto 26px', maxWidth: 420, color: '#64748b', fontSize: 15, lineHeight: 1.7 }}>
            {alreadyCompleted ? 'Anggota tim Anda sudah mengirim hasil survei ini. Tidak perlu mengirim ulang.' : 'Hasil survei sudah tercatat.'}{nomorTiket ? <> {' '}Tiket <strong style={{ color: '#334155' }}>{nomorTiket}</strong>.</> : ''} Anda dapat kembali ke daftar laporan lapangan.
          </p>
          <button type="button" onClick={() => router.replace('/dashboard/petugas/survei')} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 46, padding: '0 22px', border: 0, borderRadius: 10, background: '#0d9488', color: '#fff', fontSize: 14, fontWeight: 750, cursor: 'pointer', boxShadow: '0 6px 16px rgba(13,148,136,.24)' }}>
            Kembali ke daftar laporan <ArrowRight size={17} />
          </button>
        </section>
      </div>
    );
  }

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
                Nomor Tiket: <span style={{ color: '#2563eb', fontWeight: 'bold' }}>{nomorTiket || '-'}</span>
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" onClick={() => router.back()} style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#ef4444', color: '#fff', padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
              <X size={16} /> Batalkan
            </button>
          </div>
        </div>

        {/* ISI FORM */}
        <div style={{ display: 'grid', gridTemplateColumns: isGeolistrik ? 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))' : '1fr', alignItems: 'start', gap: '16px', padding: '18px clamp(16px, 2.5vw, 26px)' }}>
          
          {/* KOLOM KIRI */}
          <div>
            <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1e293b', margin: '0 0 14px', borderBottom: '1px solid #cbd5e1', paddingBottom: '9px' }}>
                Data & Catatan Teknis Survei
              </h2>
              
              <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Tanggal Survei *</label>
                <input type="date" name="tanggal_survei" value={form.tanggal_survei} onChange={handleChange} className="profile-input" style={{ width: '100%', backgroundColor: '#fff' }} required />
              </div>

              {!isGeolistrik && <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Kondisi / Temuan Lapangan *</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '14px', color: '#334155' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><input type="radio" name="kondisi_kekeringan" value="Kritis" checked={form.kondisi_kekeringan === 'Kritis'} onChange={handleChange} /> Kritis / Kering</label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><input type="radio" name="kondisi_kekeringan" value="Sedang" checked={form.kondisi_kekeringan === 'Sedang'} onChange={handleChange} /> Sedang / Debit Akut</label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><input type="radio" name="kondisi_kekeringan" value="Ringan" checked={form.kondisi_kekeringan === 'Ringan'} onChange={handleChange} /> Ringan / Keruh</label>
                </div>
              </div>}

              {isGeolistrik ? (
                <div style={{ marginBottom: '14px' }}>
                  <label className="form-label">Catatan Hasil Survei *</label>
                  <textarea name="hasil_survei" value={form.hasil_survei} onChange={handleChange} rows={5} placeholder="Tuliskan rangkuman dan catatan hasil survei geolistrik..." className="profile-input" style={{ width: '100%', resize: 'vertical', backgroundColor: '#fff' }} required />
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '15px' }}><label className="form-label">Hasil Survei *</label><textarea name="hasil_survei" value={form.hasil_survei} onChange={handleChange} rows={4} placeholder="Verifikasi faktual lapangan..." className="profile-input" style={{ width: '100%', resize: 'vertical', backgroundColor: '#fff' }} required /></div>
                  <div><label className="form-label">Rekomendasi *</label><textarea name="rekomendasi" value={form.rekomendasi} onChange={handleChange} rows={4} placeholder="1. Distribusi air tangki..." className="profile-input" style={{ width: '100%', resize: 'vertical', backgroundColor: '#fff' }} required /></div>
                </>
              )}

              <div style={{ marginTop: isGeolistrik ? 0 : 16, paddingTop: isGeolistrik ? 0 : 14, borderTop: isGeolistrik ? 0 : '1px solid #e2e8f0' }}>
                <ImageUploadField files={foto ? [foto] : []} onFilesChange={(files) => setFoto(files[0] || null)} label="Foto dokumentasi *" maxFiles={1} />
              </div>
            </div>
          </div>

          {isGeolistrik && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', alignItems: 'start', gap: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px' }}>
            <div><ImageUploadField files={fotoScan ? [fotoScan] : []} onFilesChange={(files) => setFotoScan(files[0] || null)} label="Foto scan hasil geolistrik *" maxFiles={1} /></div>
            <div><label className="form-label">Penjelasan rinci hasil geolistrik *</label><textarea name="hasil_geolistrik" value={form.hasil_geolistrik} onChange={handleChange} rows={5} placeholder="Jelaskan pembacaan scan, kedalaman, indikasi lapisan, potensi akuifer, dan interpretasi teknis..." className="profile-input" style={{ width: '100%', minHeight: 132, resize: 'vertical', backgroundColor: '#fff' }} required /></div>
          </div>}

          {/* Peta diletakkan satu baris penuh agar tidak menyisakan kolom kosong. */}
          <div style={{ gridColumn: '1 / -1', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 'bold', color: '#1e293b', margin: '0 0 14px', borderBottom: '1px solid #cbd5e1', paddingBottom: '9px' }}>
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

        {/* FOOTER FORM */}
        <div style={{ padding: '20px 30px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569' }}>
            <input type="checkbox" required style={{ width: '16px', height: '16px' }} />
            Saya menyatakan dengan sesungguhnya bahwa data pengukuran ini akurat.
          </label>
          <button onClick={handleSubmit} disabled={isLoading} style={{ backgroundColor: '#0d9488', color: '#fff', padding: '12px 32px', borderRadius: '8px', border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '14px', boxShadow: '0 4px 10px rgba(13, 148, 136, 0.3)' }}>
            {isLoading ? "MENYIMPAN..." : "KIRIM HASIL SURVEI"}
          </button>
        </div>

      </div>
    </div>
  );
}
