"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  FileText, User, Phone, Clock, MapPin, Crosshair, RefreshCw, Send, Home, Loader2
} from "lucide-react";
import Navbar from "@/components/Navbar";
import ImageUploadField from "@/components/ImageUploadField";
import { notifyReportsUpdated } from "@/lib/report-events";
import { showPopupNotification } from "@/lib/popup-notifications";
import { toApiErrorInfo } from '@/lib/api-error-info';


const PetaFormLokasi = dynamic(() => import("@/components/PetaFormLokasi"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", minHeight: "350px", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#f3f4f6", borderRadius: "12px" }}>
      <Loader2 className="animate-spin" size={24} color="#2563eb" />
    </div>
  ),
});

type Wilayah = { kecamatan: string; desa: string };

export default function LaporanPage() {
  const router = useRouter();
  const [isChecked, setIsChecked] = useState(false);
  const [currentTime, setCurrentTime] = useState("");

  const [form, setForm] = useState({
    nama_pelapor: "",
    kontak_pelapor: "",
    deskripsi: "",
    kecamatan: "",
    id_desa: "",
    dusun: "",
    rtrw: "",
    lokasi: null as [number, number] | null,
  });

  const [wilayah, setWilayah] = useState<Wilayah>({ kecamatan: "-", desa: "-" });
  const [fotos, setFotos] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [addressSuggestions, setAddressSuggestions] = useState<Array<{ label: string; coordinates: [number, number] }>>([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [addressSearchMessage, setAddressSearchMessage] = useState<string | null>(null);
  const [selectedAddress, setSelectedAddress] = useState('');

  useEffect(() => {
    const updateClock = () => setCurrentTime(new Intl.DateTimeFormat("id-ID", {
      day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Jakarta",
    }).format(new Date()) + " WIB");
    updateClock();
    const clockTimer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    const query = form.dusun.trim();
    if (query && query === selectedAddress) {
      setAddressSuggestions([]);
      setIsSearchingAddress(false);
      return;
    }
    if (query.length < 3) {
      setAddressSuggestions([]);
      setIsSearchingAddress(false);
      setAddressSearchMessage(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingAddress(true);
      setAddressSearchMessage(null);
      try {
        const response = await fetch(`/api/geocoding/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data?.message || 'Pencarian alamat gagal.');
        setAddressSuggestions(Array.isArray(data?.results) ? data.results : []);
        if (!data?.results?.length) setAddressSearchMessage('Alamat belum ditemukan. Coba nama jalan atau tempat yang lebih lengkap.');
      } catch (error) {
        const apiError = toApiErrorInfo(error);
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          setAddressSuggestions([]);
          setAddressSearchMessage(apiError.message || 'Pencarian alamat sedang tidak tersedia.');
        }
      } finally {
        if (!controller.signal.aborted) setIsSearchingAddress(false);
      }
    }, 650);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [form.dusun, selectedAddress]);

  const handleLocationSelect = (lat: number, lng: number, dataWilayah: { id_desa: string; kecamatan: string; desa: string } | null) => {
    setGpsAccuracy(null);
    if (dataWilayah && dataWilayah.id_desa) {
      setForm((prev) => ({ ...prev, lokasi: [lat, lng], id_desa: dataWilayah.id_desa, kecamatan: dataWilayah.kecamatan }));
      setWilayah({ kecamatan: dataWilayah.kecamatan, desa: dataWilayah.desa });
      setErrorMsg(null);
    } else {
      setForm((prev) => ({ ...prev, lokasi: [lat, lng], id_desa: "", kecamatan: "" }));
      setWilayah({ kecamatan: "Di Luar Jember", desa: "-" });
    }
  };

  const pilihSaranAlamat = async (suggestion: { label: string; coordinates: [number, number] }) => {
    const [lng, lat] = suggestion.coordinates;
    setAddressSuggestions([]);
    setAddressSearchMessage(null);
    setSelectedAddress(suggestion.label);
    setForm((prev) => ({ ...prev, dusun: suggestion.label, lokasi: [lat, lng], id_desa: '', kecamatan: '' }));
    setWilayah({ kecamatan: 'Mendeteksi...', desa: 'Mendeteksi...' });

    try {
      const response = await fetch(`/api/proxy/wilayah/resolve?lat=${lat}&lng=${lng}`);
      if (!response.ok) throw new Error('Gagal menentukan desa dari titik alamat.');
      const json = await response.json();
      const data = json.data || json;
      const idDesa = data?.id_desa || data?.desa_id;
      const namaKecamatan = data?.kecamatan || data?.nama_kecamatan;
      const namaDesa = data?.desa || data?.nama_desa;

      if (idDesa && namaKecamatan && namaDesa) {
        handleLocationSelect(lat, lng, {
          id_desa: String(idDesa),
          kecamatan: namaKecamatan,
          desa: namaDesa,
        });
      } else {
        handleLocationSelect(lat, lng, null);
        setAddressSearchMessage('Alamat yang dipilih berada di luar wilayah Jember. Pilih alamat lain atau tandai lokasi di peta.');
      }
    } catch (error) {
    const apiError = toApiErrorInfo(error);
      handleLocationSelect(lat, lng, null);
      setAddressSearchMessage(apiError.message || 'Gagal menentukan desa untuk alamat ini.');
    }
  };

  const handleAddressChange = (value: string) => {
    setSelectedAddress('');
    setForm((prev) => ({ ...prev, dusun: value, lokasi: null, id_desa: '', kecamatan: '' }));
    setWilayah({ kecamatan: '-', desa: '-' });
    setAddressSearchMessage(null);
  };

  const ambilLokasiSaya = () => {
    if (!navigator.geolocation) { const message = "Browser tidak mendukung geolokasi."; setErrorMsg(message); showPopupNotification('error', message); return; }
    setIsLocating(true);
    setErrorMsg(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setGpsAccuracy(pos.coords.accuracy);
        setForm((f) => ({ ...f, lokasi: [lat, lng] }));
        
        try {
          const res = await fetch(`/api/proxy/wilayah/resolve?lat=${lat}&lng=${lng}`);
          if (!res.ok) throw new Error("Gagal mengambil data wilayah");
          const json = await res.json();
          const data = json.data || json;

          const idDesa = data?.id_desa || data?.desa_id;
          const namaKec = data?.kecamatan || data?.nama_kecamatan;
          const namaDesa = data?.desa || data?.nama_desa;

          if (idDesa && namaKec && namaDesa) {
             handleLocationSelect(lat, lng, { id_desa: String(idDesa), kecamatan: namaKec, desa: namaDesa });
          } else {
             handleLocationSelect(lat, lng, null);
             const message = "Lokasi GPS Anda terdeteksi di luar Jember. Silakan geser/klik peta manual."; setErrorMsg(message); showPopupNotification('error', message);
          }
        } catch (error) {
    const apiError = toApiErrorInfo(error);
          setForm((current) => ({ ...current, lokasi: [lat, lng], id_desa: '', kecamatan: '' }));
          setWilayah({ kecamatan: 'Belum terdeteksi', desa: 'Pilih titik pada peta', });
          const message = "Lokasi GPS berhasil didapat, tetapi koordinat belum dapat dicocokkan dengan desa/kecamatan. Coba pilih titik pada peta atau ulangi beberapa saat lagi.";
          setErrorMsg(message);
          showPopupNotification('error', message);
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        const message = err.code === 1 ? "Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda lalu coba kembali." : "Gagal mengambil lokasi: " + err.message; setErrorMsg(message); showPopupNotification('error', message);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!form.nama_pelapor.trim()) return setErrorMsg("Nama pelapor wajib diisi.");
    if (!form.kontak_pelapor.trim()) return setErrorMsg("Kontak wajib diisi.");
    if (!form.deskripsi.trim()) return setErrorMsg("Deskripsi wajib diisi.");
    if (!form.id_desa) return setErrorMsg("Desa wajib dipilih (pastikan titik berada di dalam Jember).");
    if (!form.lokasi) return setErrorMsg("Silakan tandai lokasi di peta.");
    if (!form.dusun.trim()) return setErrorMsg("Nama Dusun/Jalan wajib diisi.");
    if (fotos.length === 0) return setErrorMsg("Minimal 1 foto wajib diunggah.");
    if (!isChecked) return setErrorMsg("Anda harus menyetujui pernyataan kebenaran data.");

    const token = localStorage.getItem('token'); 
    const alamat_lokasi = [form.dusun, form.rtrw].filter(Boolean).join(", ");
    
    const fd = new FormData();
    fd.append("tanggal_pelaporan", new Date().toISOString());
    fd.append("nama_pelapor", form.nama_pelapor.trim());
    fd.append("kontak_pelapor", form.kontak_pelapor.trim());
    fd.append("deskripsi", form.deskripsi.trim());
    fd.append("id_desa", form.id_desa);
    fd.append("alamat_lokasi", alamat_lokasi);
    
    // ✅ OPSI A: Mengirim Lokasi sebagai Array 1 Dimensi [lng, lat]
    fd.append("lokasi[0]", String(form.lokasi[1])); // Longitude
    fd.append("lokasi[1]", String(form.lokasi[0])); // Latitude

    fotos.forEach((f) => fd.append("foto[]", f));

    setSubmitting(true);
    try {
      const headers: HeadersInit = { Accept: "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch('/api/proxy/laporan-kekeringan', { method: "POST", headers, body: fd });
      const data = await res.json().catch(() => ({}));
      
      if (!res.ok) throw new Error(data?.message || "Gagal mengirim laporan.");

      notifyReportsUpdated();
      setSuccessMsg("Laporan berhasil dikirim!");
      showPopupNotification('success', 'Laporan berhasil dikirim dan akan segera ditinjau oleh admin.');
      setForm({ nama_pelapor: "", kontak_pelapor: "", deskripsi: "", kecamatan: "", id_desa: "", dusun: "", rtrw: "", lokasi: null });
      setWilayah({ kecamatan: "-", desa: "-" });
      setFotos([]);
      setIsChecked(false);
    } catch (err) {
    const apiError = toApiErrorInfo(err);
      setErrorMsg(apiError.message || "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", width: "100%", paddingTop: "120px", paddingBottom: "60px", paddingLeft: "20px", paddingRight: "20px", position: "relative", backgroundImage: "url('/images/background.png')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed", fontFamily: "sans-serif" }}>
      <Navbar />
      <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(255, 255, 255, 0.4)", pointerEvents: "none" }} />
      <div style={{ position: "relative", maxWidth: "1240px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px", zIndex: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "24px", alignItems: "stretch" }}>
          
          <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "32px", display: "flex", flexDirection: "column", gap: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #f1f5f9", paddingBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#0f172a", fontWeight: 700, fontSize: "16px" }}>
                <div style={{ padding: "8px", backgroundColor: "#eff6ff", borderRadius: "8px" }}><FileText size={20} color="#2563eb" /></div>
                Identitas & Deskripsi Kejadian
              </div>
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Nama Pelapor <span style={{ color: "#ef4444" }}>*</span></label>
              <div style={{ position: "relative" }}>
                <div style={{ position: "absolute", top: 0, bottom: 0, left: "14px", display: "flex", alignItems: "center", pointerEvents: "none" }}><User size={18} color="#94a3b8" /></div>
                <input type="text" placeholder="Nama Lengkap" value={form.nama_pelapor} onChange={(e) => setForm({ ...form, nama_pelapor: e.target.value })} style={{ width: "100%", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px 12px 42px", outline: "none" }} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Kontak WA <span style={{ color: "#ef4444" }}>*</span></label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: "6px", borderRight: "1px solid #e2e8f0", backgroundColor: "#f1f5f9" }}><Phone size={16} color="#64748b" /><span style={{ fontSize: "14px", fontWeight: 600, color: "#475569" }}>+62</span></div>
                  <input type="text" placeholder="81234567890" value={form.kontak_pelapor} onChange={(e) => setForm({ ...form, kontak_pelapor: e.target.value.replace(/\D/g, "") })} style={{ width: "100%", backgroundColor: "transparent", fontSize: "14px", padding: "12px", outline: "none", border: "none" }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Waktu pengajuan</label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px 14px", gap: "10px" }}><Clock size={16} color="#94a3b8" /><span style={{ fontSize: "13px", color: "#334155", fontWeight: 500 }}>{currentTime}</span></div>
              </div>
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Deskripsi Masalah <span style={{ color: "#ef4444" }}>*</span></label>
              <textarea placeholder="Jelaskan kondisi kekeringan..." rows={3} value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} style={{ width: "100%", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "14px", outline: "none", resize: "none" }} />
            </div>
            <div>
              <ImageUploadField files={fotos} onFilesChange={setFotos} />
            </div>
          </div>

          <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "32px", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #f1f5f9", paddingBottom: "16px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#0f172a", fontWeight: 700, fontSize: "16px" }}>
                  <div style={{ padding: "8px", backgroundColor: "#eff6ff", borderRadius: "8px" }}><MapPin size={20} color="#2563eb" /></div>
                  Penetapan Titik Lokasi
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>Klik pada peta untuk menandai lokasi</div>
              </div>
            </div>
            <div style={{ width: "100%", height: "350px", borderRadius: "12px", overflow: "hidden", border: "1px solid #e2e8f0", position: "relative" }}>
              <PetaFormLokasi lokasi={form.lokasi} onLocationSelect={handleLocationSelect} />
            </div>
            <div style={{ backgroundColor: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "12px", padding: "16px" }}>
              <p style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: 0 }}>
                {form.lokasi ? `Kec. ${wilayah.kecamatan}, Desa ${wilayah.desa}` : "Belum ada lokasi terpilih"}
              </p>
              <p style={{ fontSize: "12px", color: "#64748b", marginTop: "4px", margin: 0 }}>
                {form.lokasi ? `Koordinat: ${form.lokasi[0].toFixed(5)}, ${form.lokasi[1].toFixed(5)}` : "Silakan klik pada peta untuk menandai lokasi."}
              </p>
              {gpsAccuracy != null && <p style={{ margin: '5px 0 0', color: gpsAccuracy > 100 ? '#b45309' : '#64748b', fontSize: 11 }}>Perkiraan akurasi GPS: ±{Math.round(gpsAccuracy)} m{gpsAccuracy > 100 ? '. Geser/klik pin pada peta untuk memperbaiki titik.' : ''}</p>}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginTop: "8px" }}>
              <div>
                <label htmlFor="alamat-jalan" style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Cari alamat / nama jalan <span style={{ color: "#ef4444" }}>*</span></label>
                <div style={{ position: "relative" }}>
                  <div style={{ position: "absolute", top: 0, bottom: 0, left: "14px", display: "flex", alignItems: "center", pointerEvents: "none" }}><Home size={16} color="#94a3b8" /></div>
                  <input id="alamat-jalan" type="text" autoComplete="off" placeholder="Ketik nama jalan atau tempat di Jember" value={form.dusun} onChange={(e) => handleAddressChange(e.target.value)} style={{ width: "100%", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px 12px 40px", outline: "none" }} />
                  {addressSuggestions.length > 0 && (
                    <div role="listbox" aria-label="Saran alamat" style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 1200, maxHeight: 220, overflowY: 'auto', background: 'white', border: '1px solid #cbd5e1', borderRadius: 10, boxShadow: '0 8px 20px rgba(15,23,42,0.15)' }}>
                      {addressSuggestions.map((suggestion, index) => (
                        <button key={`${suggestion.label}-${index}`} type="button" role="option" onMouseDown={(event) => event.preventDefault()} onClick={() => void pilihSaranAlamat(suggestion)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', background: 'white', border: 'none', borderBottom: index < addressSuggestions.length - 1 ? '1px solid #e2e8f0' : 'none', color: '#1e293b', cursor: 'pointer', fontSize: 13 }}>
                          <MapPin size={14} style={{ display: 'inline', marginRight: 6, color: '#2563eb' }} />{suggestion.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <p style={{ margin: '5px 0 0', fontSize: 11, color: '#64748b' }}>
                  {isSearchingAddress ? 'Mencari alamat…' : addressSearchMessage || 'Pilih saran untuk memindahkan pin. Hasil bisa berupa perkiraan ruas jalan; seret pin atau klik titik kejadian yang tepat.'}
                </p>
                <p style={{ margin: '3px 0 0', fontSize: 10, color: '#94a3b8' }}>Pencarian alamat menggunakan data OpenStreetMap melalui Photon.</p>
              </div>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>RT / RW</label>
                <input type="text" placeholder="Cth: 001/002" value={form.rtrw} onChange={(e) => setForm({ ...form, rtrw: e.target.value })} style={{ width: "100%", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px", outline: "none" }} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "auto" }}>
              <button type="button" onClick={ambilLokasiSaya} disabled={isLocating} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", backgroundColor: isLocating ? "#e2e8f0" : "#eff6ff", color: isLocating ? "#94a3b8" : "#1d4ed8", fontWeight: "bold", fontSize: "13px", padding: "12px", borderRadius: "8px", border: "1px solid #bfdbfe", cursor: isLocating ? "not-allowed" : "pointer" }}>
                {isLocating ? <Loader2 size={16} className="animate-spin" /> : <Crosshair size={16} />} 
                {isLocating ? "Mencari..." : "Pusatkan ke Saya"}
              </button>
              <button type="button" onClick={() => { setForm((f) => ({ ...f, lokasi: null, id_desa: "" })); setWilayah({ kecamatan: "-", desa: "-" }); setGpsAccuracy(null); setErrorMsg(null); }} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", backgroundColor: "#f9fafb", color: "#374151", fontWeight: "bold", fontSize: "13px", padding: "12px", borderRadius: "8px", border: "1px solid #e5e7eb", cursor: "pointer" }}>
                <RefreshCw size={16} /> Reset Marker
              </button>
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)", padding: "24px 32px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "24px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", maxWidth: "700px" }}>
            <input type="checkbox" id="persetujuan" checked={isChecked} onChange={(e) => setIsChecked(e.target.checked)} style={{ marginTop: "4px", width: "20px", height: "20px", cursor: "pointer", accentColor: "#0d9488" }} />
            <label htmlFor="persetujuan" style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, cursor: "pointer" }}>
              <span style={{ fontWeight: 600, color: "#0f172a", display: "block", marginBottom: "4px" }}>Pernyataan Kebenaran Data</span>
              Saya menyatakan data laporan ini adalah fakta sebenarnya dan dapat dipertanggungjawabkan.
            </label>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px", width: "100%", maxWidth: "320px", justifyContent: "flex-end" }}>
            <Link href="/" style={{ flex: 1, textAlign: "center", padding: "12px 24px", fontSize: "14px", fontWeight: 600, color: "#ef4444", backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", textDecoration: "none" }}>Batal</Link>
            <button onClick={handleSubmit} disabled={!isChecked || submitting} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "12px 24px", fontSize: "14px", fontWeight: 600, color: "#ffffff", backgroundColor: isChecked && !submitting ? "#0d9488" : "#cbd5e1", borderRadius: "10px", border: "none", cursor: isChecked && !submitting ? "pointer" : "not-allowed" }}>
              <Send size={18} /> {submitting ? "Mengirim..." : "Kirim"}
            </button>
          </div>
        </div>

        {errorMsg && <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "12px 16px", borderRadius: "8px", fontSize: "13px" }}>{errorMsg}</div>}
        {successMsg && <div style={{ backgroundColor: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "12px 16px", borderRadius: "8px", fontSize: "13px" }}>{successMsg}</div>}
      </div>
    </div>
  );
}
