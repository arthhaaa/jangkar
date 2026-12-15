"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  FileText, User, Phone, Clock, MapPin, Crosshair, RefreshCw, Send,
} from "lucide-react";
import ImageUploadField from "@/components/ImageUploadField";
import { notifyReportsUpdated } from "@/lib/report-events";
import { showPopupNotification } from "@/lib/popup-notifications";
import { toApiErrorInfo } from '@/lib/api-error-info';


const PetaFormLokasi = dynamic(() => import("@/components/PetaFormLokasi"), {
  ssr: false,
  loading: () => <div style={{ width: "100%", height: "100%", minHeight: 350, display: "grid", placeItems: "center", background: "#f3f4f6" }}>Memuat peta...</div>,
});

type Wilayah = { kecamatan: string; desa: string; akurasi: string };

export default function WargaLaporanPage() {
  const [isChecked, setIsChecked] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [addressSuggestions, setAddressSuggestions] = useState<Array<{ label: string; coordinates: [number, number] }>>([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [addressSearchMessage, setAddressSearchMessage] = useState<string | null>(null);
  const [selectedAddress, setSelectedAddress] = useState("");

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

  const [wilayah, setWilayah] = useState<Wilayah>({ kecamatan: "-", desa: "-", akurasi: "0" });
  const [fotos, setFotos] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const updateClock = () => setCurrentTime(new Intl.DateTimeFormat("id-ID", {
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Jakarta",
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
          cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data?.message || "Pencarian alamat gagal.");
        const results = Array.isArray(data?.results) ? data.results : [];
        setAddressSuggestions(results);
        if (!results.length) setAddressSearchMessage("Alamat belum ditemukan. Coba nama jalan atau tempat yang lebih lengkap.");
      } catch (error) {
        const apiError = toApiErrorInfo(error);
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setAddressSuggestions([]);
          setAddressSearchMessage(apiError.message || "Pencarian alamat sedang tidak tersedia.");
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

  useEffect(() => {
    async function fetchUserData() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const response = await res.json();
          const user = response.data?.user ?? response.data ?? response.user;

          if (user) {
            let phoneNumber = String(user.no_hp || "").replace(/\D/g, "");
            phoneNumber = phoneNumber.replace(/^0/, "").replace(/^62/, "").slice(0, 12);

            setForm((prev) => ({
              ...prev,
              nama_pelapor: user.nama_panjang || user.nama || "",
              kontak_pelapor: phoneNumber,
            }));
          }
        }
      } catch (error) {
        console.error("Gagal mengambil data user:", error);
      } finally {
        setIsLoadingUser(false);
      }
    }
    fetchUserData();
  }, []);

  // ✅ PERBAIKAN: Gunakan fetch('/api/...') bukan apiClient agar terbebas dari CORS
  const resolveWilayah = async (lat: number, lng: number) => {
    setWilayah({ kecamatan: "Memuat...", desa: "...", akurasi: "0" });
    try {
      const res = await fetch(`/api/proxy/wilayah/resolve?lat=${lat}&lng=${lng}`);
      if (!res.ok) throw new Error("Gagal menentukan desa dari titik lokasi.");
      const data = await res.json();
      const result = data.data || data; // Handle format response Laravel

      setWilayah({
        kecamatan: result.kecamatan || result.nama_kecamatan || "Tidak Diketahui",
        desa: result.desa || result.nama_desa || "Tidak Diketahui",
        akurasi: "99.0",
      });
      setForm((f) => ({ ...f, id_desa: result.id_desa || result.desa_id || "" }));
    } catch {
      setWilayah({ kecamatan: "Di Luar Jember", desa: "Titik terlalu jauh", akurasi: "0" });
      setForm((f) => ({ ...f, id_desa: "" }));
    }
  };

  const handleLocationSelect = (lat: number, lng: number, dataWilayah: { id_desa: string; kecamatan: string; desa: string } | null) => {
    setForm((prev) => ({ ...prev, lokasi: [lat, lng], id_desa: dataWilayah?.id_desa || "", kecamatan: dataWilayah?.kecamatan || "" }));
    setWilayah({
      kecamatan: dataWilayah?.kecamatan || "Di Luar Jember",
      desa: dataWilayah?.desa || "-",
      akurasi: dataWilayah ? "99.0" : "0",
    });
  };

  const ambilLokasiSaya = () => {
    if (!navigator.geolocation) {
      setErrorMsg("Browser tidak mendukung geolokasi."); showPopupNotification('error', "Browser tidak mendukung geolokasi.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setForm((f) => ({ ...f, lokasi: [lat, lng] }));
        resolveWilayah(lat, lng);
      },
      (err) => { const message = err.code === 1 ? "Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda lalu coba kembali." : "Gagal mengambil lokasi: " + err.message; setErrorMsg(message); showPopupNotification('error', message); }
    );
  };

  const handleAddressChange = (value: string) => {
    setSelectedAddress("");
    setForm((prev) => ({ ...prev, dusun: value, lokasi: null, id_desa: "", kecamatan: "" }));
    setWilayah({ kecamatan: "-", desa: "-", akurasi: "0" });
    setAddressSearchMessage(null);
  };

  const pilihSaranAlamat = async (suggestion: { label: string; coordinates: [number, number] }) => {
    const [lng, lat] = suggestion.coordinates;
    setSelectedAddress(suggestion.label);
    setAddressSuggestions([]);
    setAddressSearchMessage(null);
    setForm((prev) => ({ ...prev, dusun: suggestion.label, lokasi: [lat, lng], id_desa: "", kecamatan: "" }));
    setWilayah({ kecamatan: "Mendeteksi...", desa: "Mendeteksi...", akurasi: "0" });

    try {
      const response = await fetch(`/api/proxy/wilayah/resolve?lat=${lat}&lng=${lng}`);
      if (!response.ok) throw new Error("Gagal menentukan desa untuk alamat ini.");
      const json = await response.json();
      const data = json.data || json;
      const idDesa = data.id_desa || data.desa_id;
      const kecamatan = data.kecamatan || data.nama_kecamatan;
      const desa = data.desa || data.nama_desa;
      if (idDesa && kecamatan && desa) {
        handleLocationSelect(lat, lng, { id_desa: String(idDesa), kecamatan, desa });
      } else {
        handleLocationSelect(lat, lng, null);
        setAddressSearchMessage("Alamat ini di luar Jember. Pilih alamat lain atau tandai titik langsung di peta.");
      }
    } catch (error) {
    const apiError = toApiErrorInfo(error);
      handleLocationSelect(lat, lng, null);
      setAddressSearchMessage(apiError.message || "Gagal menentukan desa untuk alamat ini.");
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!form.nama_pelapor.trim()) return setErrorMsg("Nama pelapor wajib diisi.");
    if (!form.kontak_pelapor.trim()) return setErrorMsg("Kontak wajib diisi.");
    if (form.kontak_pelapor.length > 12) return setErrorMsg("Nomor WhatsApp maksimal 13 angka termasuk awalan 0.");
    if (!form.deskripsi.trim()) return setErrorMsg("Deskripsi wajib diisi.");
    if (!form.lokasi) return setErrorMsg("Silakan tandai lokasi di peta.");
    if (fotos.length === 0) return setErrorMsg("Minimal 1 foto wajib diunggah.");
    if (!isChecked) return setErrorMsg("Anda harus menyetujui pernyataan kebenaran data.");

    const alamat_lokasi = [form.dusun, form.rtrw].filter(Boolean).join(", ");
    const fd = new FormData();
    fd.append("tanggal_pelaporan", new Date().toISOString());
    fd.append("nama_pelapor", form.nama_pelapor.trim());
    // UI menampilkan +62, sedangkan backend menyimpan format nomor nasional 0xxxxxxxxxx.
    fd.append("kontak_pelapor", `0${form.kontak_pelapor.trim()}`);
    fd.append("deskripsi", form.deskripsi.trim());
    if (form.id_desa) fd.append("id_desa", form.id_desa); 
    fd.append("alamat_lokasi", alamat_lokasi);
    
    fd.append("lokasi[type]", "Point");
    fd.append("lokasi[coordinates][0]", form.lokasi[1].toString()); 
    fd.append("lokasi[coordinates][1]", form.lokasi[0].toString()); 
    fotos.forEach((f) => fd.append("foto[]", f));

    setSubmitting(true);
    try {   
      // ✅ Panggil jembatan Next.js (pastikan tidak ada double slash)
      const res = await fetch(`/api/laporan/kekeringan`, {
        method: "POST",
        body: fd,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Gagal mengirim laporan.");

      notifyReportsUpdated();
      setSuccessMsg("Laporan berhasil dikirim!");
      showPopupNotification('success', 'Laporan berhasil dikirim dan akan segera ditinjau oleh admin.');
      
      setForm((prev) => ({ 
        ...prev, 
        deskripsi: "", 
        kecamatan: "", 
        id_desa: "", 
        dusun: "", 
        rtrw: "", 
        lokasi: null 
      }));
      setWilayah({ kecamatan: "-", desa: "-", akurasi: "0" });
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
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        paddingTop: "24px",
        paddingBottom: "60px",
        paddingLeft: "20px",
        paddingRight: "20px",
        backgroundColor: "transparent",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ position: "relative", maxWidth: "1240px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}>
        
        <div style={{ marginBottom: "10px", background: "rgba(255,255,255,0.85)", padding: "20px", borderRadius: "16px", backdropFilter: "blur(10px)", boxShadow: "0 4px 6px rgba(0,0,0,0.05)" }}>
          <h1 style={{ fontSize: "24px", fontWeight: "bold", color: "#0f172a", margin: 0 }}>Buat Laporan Kekeringan</h1>
          <p style={{ color: "#334155", marginTop: "8px", fontSize: "14px" }}>Laporkan kondisi kekeringan di wilayah Anda dengan mengisi form di bawah ini.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "24px", alignItems: "stretch" }}>
          
          <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "32px", display: "flex", flexDirection: "column", gap: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #f1f5f9", paddingBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#0f172a", fontWeight: 700, fontSize: "16px" }}>
                <div style={{ padding: "8px", backgroundColor: "#eff6ff", borderRadius: "8px" }}><FileText size={20} color="#2563eb" /></div>
                Identitas & Deskripsi Kejadian
              </div>
              <div style={{ fontSize: "11px", color: "#1d4ed8", backgroundColor: "#eff6ff", padding: "6px 10px", borderRadius: "6px", fontWeight: 600, border: "1px solid #dbeafe" }}>
                Formulir BPBD
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155" }}>Nama Pelapor <span style={{ color: "#ef4444" }}>*</span></label>
                <span style={{ fontSize: "11px", color: "#94a3b8", fontStyle: "italic" }}>Terisi dari profil warga</span>
              </div>
              <div style={{ position: "relative" }}>
                <div style={{ position: "absolute", top: 0, bottom: 0, left: "14px", display: "flex", alignItems: "center", pointerEvents: "none" }}><User size={18} color="#94a3b8" /></div>
                <input 
                  type="text" 
                  placeholder={isLoadingUser ? "Memuat nama..." : "Nama Lengkap"} 
                  value={form.nama_pelapor} 
                  onChange={(e) => setForm({ ...form, nama_pelapor: e.target.value })} 
                  readOnly={Boolean(form.nama_pelapor)}
                  disabled={isLoadingUser}
                  style={{ width: "100%", backgroundColor: "#f1f5f9", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px 12px 42px", outline: "none", color: "#0f172a" }} 
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Kontak WA <span style={{ color: "#ef4444" }}>*</span></label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: "6px", borderRight: "1px solid #e2e8f0", backgroundColor: "#f1f5f9" }}><Phone size={16} color="#64748b" /><span style={{ fontSize: "14px", fontWeight: 600, color: "#475569" }}>+62</span></div>
                  <input 
                    type="tel"
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="81234567890" 
                    value={form.kontak_pelapor} 
                    onChange={(e) => setForm({ ...form, kontak_pelapor: e.target.value.replace(/\D/g, "").replace(/^0/, "").replace(/^62/, "").slice(0, 12) })}
                    readOnly={Boolean(form.kontak_pelapor)}
                    disabled={isLoadingUser}
                    style={{ width: "100%", backgroundColor: "transparent", fontSize: "14px", padding: "12px", outline: "none", border: "none" }} 
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Waktu pengajuan</label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px 14px", gap: "10px" }}><Clock size={16} color="#94a3b8" /><span style={{ fontSize: "13px", color: "#334155", fontWeight: 500 }}>{currentTime}</span></div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Deskripsi Masalah <span style={{ color: "#ef4444" }}>*</span></label>
              <textarea placeholder="Jelaskan kondisi kekeringan..." rows={4} value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} style={{ width: "100%", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "14px", outline: "none", resize: "none" }} />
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
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>Geser peta untuk menyesuaikan titik</div>
              </div>
            </div>

            <div style={{ position: "relative", width: "100%", height: "350px", borderRadius: "12px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
              <PetaFormLokasi lokasi={form.lokasi} onLocationSelect={handleLocationSelect} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div style={{ minWidth: 0 }}>
                <label htmlFor="alamat-jalan-warga" style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Cari alamat / nama jalan <span style={{ color: "#ef4444" }}>*</span></label>
                <div style={{ position: "relative" }}>
                  <div style={{ position: "absolute", top: 0, bottom: 0, left: "14px", display: "flex", alignItems: "center", pointerEvents: "none", zIndex: 1 }}><MapPin size={16} color="#94a3b8" /></div>
                  <input id="alamat-jalan-warga" type="text" autoComplete="off" placeholder="Ketik nama jalan atau tempat" value={form.dusun} onChange={(event) => handleAddressChange(event.target.value)} style={{ width: "100%", boxSizing: "border-box", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px 12px 40px", outline: "none" }} />
                  {addressSuggestions.length > 0 && (
                    <div role="listbox" aria-label="Saran alamat" style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 1200, maxHeight: 220, overflowY: "auto", background: "white", border: "1px solid #cbd5e1", borderRadius: 10, boxShadow: "0 8px 20px rgba(15,23,42,0.15)" }}>
                      {addressSuggestions.map((suggestion, index) => (
                        <button key={`${suggestion.label}-${index}`} type="button" role="option" onMouseDown={(event) => event.preventDefault()} onClick={() => void pilihSaranAlamat(suggestion)} style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 12px", background: "white", border: "none", borderBottom: index < addressSuggestions.length - 1 ? "1px solid #e2e8f0" : "none", color: "#1e293b", cursor: "pointer", fontSize: 13 }}>
                          <MapPin size={14} style={{ display: "inline", marginRight: 6, color: "#2563eb" }} />{suggestion.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <p style={{ margin: "5px 0 0", fontSize: 11, color: "#64748b" }}>{isSearchingAddress ? "Mencari alamat…" : addressSearchMessage || "Pilih saran untuk memindahkan pin; titik masih bisa disesuaikan pada peta."}</p>
                <p style={{ margin: "3px 0 0", fontSize: 10, color: "#94a3b8" }}>Pencarian alamat menggunakan data OpenStreetMap melalui Photon.</p>
              </div>
              <div>
                <label htmlFor="rtrw-warga" style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>RT / RW</label>
                <input id="rtrw-warga" type="text" placeholder="Contoh: 001/002" value={form.rtrw} onChange={(event) => setForm({ ...form, rtrw: event.target.value })} style={{ width: "100%", boxSizing: "border-box", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px", outline: "none" }} />
              </div>
            </div>

            <div style={{ backgroundColor: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "12px", padding: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                <p style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: 0 }}>
                  {form.lokasi ? `Kec. ${wilayah.kecamatan}, Desa ${wilayah.desa}` : "Belum ada lokasi terpilih"}
                </p>
                <span style={{ fontSize: "10px", fontWeight: "bold", color: "#2563eb", backgroundColor: "#fff", border: "1px solid #bfdbfe", padding: "4px 8px", borderRadius: "6px" }}>
                  {form.lokasi ? `${wilayah.akurasi}% Match` : "-"}
                </span>
              </div>
              <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                {form.lokasi 
                  ? `Koordinat: ${form.lokasi[0].toFixed(5)}, ${form.lokasi[1].toFixed(5)}` 
                  : "Silakan klik pada peta untuk menandai lokasi."}
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <button type="button" onClick={ambilLokasiSaya} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", backgroundColor: "#eff6ff", color: "#1d4ed8", fontWeight: "bold", fontSize: "13px", padding: "12px", borderRadius: "8px", border: "1px solid #bfdbfe", cursor: "pointer" }}>
                <Crosshair size={16} /> Pusatkan ke Saya
              </button>
              <button type="button" onClick={() => {
                setForm((f) => ({ ...f, lokasi: null }));
                setWilayah({ kecamatan: "-", desa: "-", akurasi: "0" });
              }} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", backgroundColor: "#f9fafb", color: "#374151", fontWeight: "bold", fontSize: "13px", padding: "12px", borderRadius: "8px", border: "1px solid #e5e7eb", cursor: "pointer" }}>
                <RefreshCw size={16} /> Reset Marker
              </button>
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "24px 32px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "24px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", maxWidth: "700px" }}>
            <input type="checkbox" id="persetujuan" checked={isChecked} onChange={(e) => setIsChecked(e.target.checked)} style={{ marginTop: "4px", width: "20px", height: "20px", cursor: "pointer", accentColor: "#0d9488" }} />
            <label htmlFor="persetujuan" style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, cursor: "pointer" }}>
              <span style={{ fontWeight: 600, color: "#0f172a", display: "block", marginBottom: "4px" }}>Pernyataan Kebenaran Data</span>
              Saya menyatakan data laporan ini adalah fakta sebenarnya dan dapat dipertanggungjawabkan.
            </label>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "16px", width: "100%", maxWidth: "320px", justifyContent: "flex-end" }}>
            <Link href="/dashboard/warga" style={{ flex: 1, textAlign: "center", padding: "12px 24px", fontSize: "14px", fontWeight: 600, color: "#ef4444", backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", textDecoration: "none" }}>Batal</Link>
            
            <button onClick={handleSubmit} disabled={!isChecked || submitting} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "12px 24px", fontSize: "14px", fontWeight: 600, color: "#ffffff", backgroundColor: isChecked && !submitting ? "#0d9488" : "#cbd5e1", borderRadius: "10px", border: "none", cursor: isChecked && !submitting ? "pointer" : "not-allowed" }}>
              <Send size={18} /> {submitting ? "Mengirim..." : "Kirim Laporan"}
            </button>
          </div>
        </div>

        {errorMsg && <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "12px 16px", borderRadius: "8px", fontSize: "13px" }}>{errorMsg}</div>}
        {successMsg && <div style={{ backgroundColor: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "12px 16px", borderRadius: "8px", fontSize: "13px" }}>{successMsg}</div>}
      </div>
    </div>
  );
}
