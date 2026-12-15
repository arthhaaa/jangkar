"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import ImageUploadField from "@/components/ImageUploadField";
import ModalPopup from "@/components/ModalPopup";
import { loadApprovedDroughtReport, type ApprovedDroughtReport } from "@/lib/approved-drought-followup";
import { showPopupNotification } from "@/lib/popup-notifications";
import {
  FileText, User, Phone, Clock, MapPin, Crosshair, RefreshCw, Send, Home, Loader2, Droplets, CheckCircle2
} from "lucide-react";
import { toApiErrorInfo } from '@/lib/api-error-info';


// Import Peta
const PetaFormLokasi = dynamic(() => import("@/components/PetaFormLokasi"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", minHeight: "350px", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#f3f4f6", borderRadius: "12px" }}>
      <Loader2 className="animate-spin" size={24} color="#2563eb" />
    </div>
  ),
});

type Wilayah = { kecamatan: string; desa: string };
const DEFAULT_TUJUAN_DROPING_IDS: Record<string, string> = {
  rumah_tangga: 'TDA01',
  sawah: 'TDA02',
  lainnya: 'TDA03',
  peternakan: 'TDA04',
};
const isOwnerWarning = (message: string) => /bukan pemilik laporan|akun ini bukan pemilik|kepemilikan titik laporan/i.test(message);

// Opsi Sektor Pengguna
const SEKTOR_OPTIONS = [
  { id: "rumah_tangga", label: "Rumah Tangga", desc: "Air minum, memasak, & sanitasi warga permukiman", icon: Home },
  { id: "sawah", label: "Sawah / Kebun", desc: "Penyelamatan tanaman hortikultura / pangan", icon: MapPin },
  { id: "peternakan", label: "Peternakan", desc: "Penyelamatan hewan ternak masyarakat", icon: User },
  { id: "lainnya", label: "Lainnya", desc: "Hal lain yang patut dirioritaskan seperti perumahan, dll", icon: FileText },
];

export default function DroppingAirPage() {
  const [isChecked, setIsChecked] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  
  // State Pengecekan Login
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [authCheckError, setAuthCheckError] = useState<string | null>(null);

  const [form, setForm] = useState({
    nama_pelapor: "",
    kontak_pelapor: "",
    deskripsi: "",
    sektor: "rumah_tangga", // Default
    keterangan_sektor: "",
    volume_air: 5000, // Default 5000 Liter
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
  const [ownerWarning, setOwnerWarning] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [linkedReport, setLinkedReport] = useState<ApprovedDroughtReport | null>(null);
  const [followupRequested, setFollowupRequested] = useState(false);
  const [tujuanDropingIds, setTujuanDropingIds] = useState<Record<string, string>>(DEFAULT_TUJUAN_DROPING_IDS);

  useEffect(() => {
    let active = true;
    fetch('/api/tujuan-dropping-air', { cache: 'no-store' })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.message || 'Daftar tujuan dropping air gagal dimuat.');
        return Array.isArray(payload?.data) ? payload.data : [];
      })
      .then((rows: Array<{ id?: string | number; nama_tujuan?: string }>) => {
        if (!active) return;
        const ids: Record<string, string> = {};
        rows.forEach((row) => {
          const name = String(row.nama_tujuan || '').toLowerCase();
          const key = name.includes('rumah') ? 'rumah_tangga'
            : name.includes('kebun') || name.includes('pertanian') ? 'sawah'
              : name.includes('ternak') ? 'peternakan' : name.includes('lain') ? 'lainnya' : '';
          if (key && row.id != null) ids[key] = String(row.id);
        });
        if (Object.keys(ids).length) setTujuanDropingIds({ ...DEFAULT_TUJUAN_DROPING_IDS, ...ids });
      })
      .catch((error) => { if (active) console.error('Gagal memuat master tujuan dropping air:', error); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const reportId = new URLSearchParams(window.location.search).get("laporanKekeringanId");
    if (!reportId) return;
    setFollowupRequested(true);
    loadApprovedDroughtReport(reportId).then((report) => {
      setLinkedReport(report);
      setForm((previous) => ({ ...previous, lokasi: report.coordinates, id_desa: report.villageId, kecamatan: report.district, dusun: report.address }));
      setWilayah({ kecamatan: report.district, desa: report.village });
    }).catch((error: Error) => {
      if (isOwnerWarning(error.message)) setOwnerWarning(error.message);
      else setErrorMsg(error.message);
    });
  }, []);

  // ✅ PENGECEKAN LOGIN SAAT HALAMAN DIBUKA
  useEffect(() => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    };
    setCurrentTime(now.toLocaleDateString("id-ID", options) + " WIB");

    async function checkSession() {
      try {
        // Login disimpan dalam HttpOnly cookie, bukan localStorage.
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.status === 401) {
          setIsAuthenticated(false);
          return;
        }
        if (!res.ok) throw new Error("Gagal memeriksa sesi login.");

        const response = await res.json();
        const user = response.data?.user ?? response.data ?? response.user;
        if (!user) throw new Error("Data profil tidak ditemukan.");

        const phoneNumber = String(user.no_hp || "")
          .replace(/\D/g, "")
          .replace(/^0/, "")
          .replace(/^62/, "")
          .slice(0, 12);
        setForm((prev) => ({
          ...prev,
          nama_pelapor: user.nama_panjang || user.nama || "",
          kontak_pelapor: phoneNumber,
        }));
        setIsAuthenticated(true);
      } catch (error) {
        console.error("Gagal memeriksa sesi warga:", error);
        setAuthCheckError("Sesi login belum dapat diperiksa. Muat ulang halaman untuk mencoba lagi.");
      }
    }

    void checkSession();
  }, []);

  const handleLocationSelect = (lat: number, lng: number, dataWilayah: { id_desa: string; kecamatan: string; desa: string } | null) => {
    if (dataWilayah && dataWilayah.id_desa) {
      setForm((prev) => ({ ...prev, lokasi: [lat, lng], id_desa: dataWilayah.id_desa, kecamatan: dataWilayah.kecamatan }));
      setWilayah({ kecamatan: dataWilayah.kecamatan, desa: dataWilayah.desa });
      setErrorMsg(null);
    } else {
      setForm((prev) => ({ ...prev, lokasi: [lat, lng], id_desa: "", kecamatan: "" }));
      setWilayah({ kecamatan: "Di Luar Jember", desa: "-" });
    }
  };

  const ambilLokasiSaya = () => {
    if (!navigator.geolocation) { const message = "Browser tidak mendukung geolokasi."; setErrorMsg(message); showPopupNotification('error', message); return; }
    setIsLocating(true);
    setErrorMsg(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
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
          handleLocationSelect(lat, lng, null);
          setErrorMsg("Gagal mendeteksi wilayah."); showPopupNotification('error', "Gagal mendeteksi wilayah.");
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
    if (followupRequested && !linkedReport) return setErrorMsg("Laporan kekeringan asal belum berhasil diverifikasi. Muat ulang halaman atau buka kembali dari detail laporan.");

    if (!form.nama_pelapor.trim()) return setErrorMsg("Nama pelapor wajib diisi.");
    if (!form.kontak_pelapor.trim()) return setErrorMsg("Kontak wajib diisi.");
    if (form.kontak_pelapor.length > 12) return setErrorMsg("Nomor WhatsApp maksimal 13 angka termasuk awalan 0.");
    if (!form.deskripsi.trim()) return setErrorMsg("Deskripsi masalah wajib diisi.");
    if (form.sektor === "lainnya" && !form.keterangan_sektor.trim()) return setErrorMsg("Jelaskan sektor lainnya yang membutuhkan dropping air.");
    if (!form.id_desa) return setErrorMsg("Desa wajib dipilih (pastikan titik berada di dalam Jember).");
    if (!form.lokasi) return setErrorMsg("Silakan tandai lokasi di peta.");
    if (!form.dusun.trim()) return setErrorMsg("Nama Dusun/Jalan wajib diisi.");
    if (form.volume_air < 1000) return setErrorMsg("Minimal volume air yang dimohon adalah 1000 Liter.");
    if (fotos.length === 0) return setErrorMsg("Minimal 1 foto wajib diunggah.");
    if (!isChecked) return setErrorMsg("Anda harus menyetujui pernyataan kebenaran data.");

    const alamat_lokasi = [form.dusun, form.rtrw].filter(Boolean).join(", ");
    const keteranganSektor = form.sektor === "peternakan"
      ? "Peternakan"
      : form.sektor === "lainnya"
        ? form.keterangan_sektor.trim()
        : "";
    const tujuanDroping = tujuanDropingIds[form.sektor];
    if (!tujuanDroping) return setErrorMsg("Pilihan tujuan belum terhubung ke data master. Muat ulang halaman lalu pilih kembali.");
    const deskripsiPengajuan = [
      form.deskripsi.trim(),
      keteranganSektor ? `Keterangan sektor tambahan: ${keteranganSektor}` : "",
    ].filter(Boolean).join("\n\n");
    
    const fd = new FormData();
    fd.append("nama_pelapor", form.nama_pelapor.trim());
    fd.append("kontak_pelapor", `0${form.kontak_pelapor.trim()}`);
    fd.append("deskripsi", deskripsiPengajuan);
    // Kirim ID record dari master tujuan-droping-air (contoh: TDA01).
    fd.append("id_tujuan_droping", tujuanDroping);
    fd.append("volume_air", String(form.volume_air));
    fd.append("id_desa", form.id_desa);
    fd.append("alamat_lokasi", alamat_lokasi);
    if (linkedReport) fd.append("laporan_kekeringan_id", linkedReport.id);
    
    // Format koordinat sesuai backend
    fd.append("lokasi[type]", "Point");
    fd.append("lokasi[coordinates][0]", String(form.lokasi[1])); 
    fd.append("lokasi[coordinates][1]", String(form.lokasi[0])); 

    fotos.forEach((f) => fd.append("foto[]", f));

    setSubmitting(true);
    try {
      // Route Next meneruskan sesi dari HttpOnly auth_token ke backend.
      const res = await fetch("/api/laporan/dropping-air", { 
        method: "POST", 
        headers: { Accept: "application/json" },
        body: fd 
      });
      
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Gagal mengirim pengajuan.");

      setSuccessMsg("Pengajuan Dropping Air berhasil dikirim! Mohon tunggu verifikasi petugas.");
      showPopupNotification('success', "Pengajuan Dropping Air berhasil dikirim! Mohon tunggu verifikasi petugas.");
      setForm((prev) => ({ ...prev, deskripsi: "", sektor: "rumah_tangga", keterangan_sektor: "", volume_air: 5000, kecamatan: "", id_desa: "", dusun: "", rtrw: "", lokasi: null }));
      setWilayah({ kecamatan: "-", desa: "-" });
      setFotos([]);
      setIsChecked(false);
    } catch (err) {
      const apiError = toApiErrorInfo(err);
      if (isOwnerWarning(String(apiError.message || ""))) setOwnerWarning(String(apiError.message));
      else setErrorMsg(apiError.message || "Terjadi kesalahan saat mengirim.");
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ TAMPILAN JIKA BELUM LOGIN
  if (isAuthenticated === false) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", backgroundImage: "url('/images/background.png')", backgroundSize: "cover", backgroundPosition: "center", fontFamily: "sans-serif" }}>
        <div style={{ backgroundColor: "white", padding: "40px", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.2)", textAlign: "center", maxWidth: "400px" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "20px" }}>
            <div style={{ padding: "16px", backgroundColor: "#fef2f2", borderRadius: "50%" }}>
              <User size={40} color="#ef4444" />
            </div>
          </div>
          <h2 style={{ fontSize: "20px", fontWeight: 700, color: "#0f172a", marginBottom: "12px" }}>Akses Ditolak</h2>
          <p style={{ fontSize: "14px", color: "#64748b", marginBottom: "24px", lineHeight: 1.6 }}>
            Anda harus login terlebih dahulu untuk dapat mengajukan permohonan Dropping Air.
          </p>
          <Link href="/auth/login" style={{ display: "block", width: "100%", padding: "12px", backgroundColor: "#0d9488", color: "white", fontWeight: 600, borderRadius: "8px", textDecoration: "none" }}>
            Login Sekarang
          </Link>
        </div>
      </div>
    );
  }

  // ✅ TAMPILAN LOADING SAAT PENGECEKAN
  if (isAuthenticated === null) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#f8fafc" }}>
        {authCheckError ? (
          <div style={{ textAlign: "center", color: "#475569" }}>
            <p>{authCheckError}</p>
            <button type="button" onClick={() => window.location.reload()} style={{ padding: "10px 16px", border: 0, borderRadius: 8, background: "#0d9488", color: "white", cursor: "pointer" }}>Muat Ulang</button>
          </div>
        ) : <Loader2 className="animate-spin" size={32} color="#0d9488" />}
      </div>
    );
  }

  // ✅ TAMPILAN FORM UTAMA (SUDAH LOGIN)
  return (
    <div style={{ minHeight: "100vh", width: "100%", paddingTop: "120px", paddingBottom: "60px", paddingLeft: "20px", paddingRight: "20px", position: "relative", backgroundImage: "url('/images/background.png')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed", fontFamily: "sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(255, 255, 255, 0.4)", pointerEvents: "none" }} />

      <div style={{ position: "relative", maxWidth: "1240px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px", zIndex: 10 }}>
        
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "24px", alignItems: "stretch" }}>
          
          {/* KARTU KIRI: FORM */}
          <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "32px", display: "flex", flexDirection: "column", gap: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #f1f5f9", paddingBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#0f172a", fontWeight: 700, fontSize: "16px" }}>
                <div style={{ padding: "8px", backgroundColor: "#eff6ff", borderRadius: "8px" }}><FileText size={20} color="#2563eb" /></div>
                Identitas & Deskripsi Kejadian
              </div>
            </div>

            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Nama Pelapor <span style={{ color: "#ef4444" }}>*</span><span style={{ marginLeft: 8, fontSize: 11, color: "#94a3b8", fontWeight: 400 }}>dari profil warga</span></label>
              <div style={{ position: "relative" }}>
                <div style={{ position: "absolute", top: 0, bottom: 0, left: "14px", display: "flex", alignItems: "center", pointerEvents: "none" }}><User size={18} color="#94a3b8" /></div>
                <input type="text" placeholder="Nama Lengkap" value={form.nama_pelapor} onChange={(e) => setForm({ ...form, nama_pelapor: e.target.value })} readOnly={Boolean(form.nama_pelapor)} style={{ width: "100%", backgroundColor: form.nama_pelapor ? "#f1f5f9" : "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px 12px 42px", outline: "none" }} />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Kontak WhatsApp <span style={{ color: "#ef4444" }}>*</span></label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: "6px", borderRight: "1px solid #e2e8f0", backgroundColor: "#f1f5f9" }}><Phone size={16} color="#64748b" /><span style={{ fontSize: "14px", fontWeight: 600, color: "#475569" }}>+62</span></div>
                  <input type="tel" inputMode="numeric" maxLength={12} placeholder="81234567890" value={form.kontak_pelapor} onChange={(e) => setForm({ ...form, kontak_pelapor: e.target.value.replace(/\D/g, "").replace(/^0/, "").replace(/^62/, "").slice(0, 12) })} readOnly={Boolean(form.kontak_pelapor)} style={{ width: "100%", backgroundColor: "transparent", fontSize: "14px", padding: "12px", outline: "none", border: "none" }} />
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

            {/* ✅ SEKTOR PENGGUNA */}
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "12px", display: "block" }}>Sektor Pengguna Utama <span style={{ color: "#ef4444" }}>*</span></label>
              <div role="radiogroup" aria-label="Pilih sektor pengguna utama" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                {SEKTOR_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = form.sektor === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id} 
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setForm((prev) => ({ ...prev, sektor: opt.id, keterangan_sektor: opt.id === "lainnya" ? prev.keterangan_sektor : "" }))}
                      style={{ 
                        width: "100%", textAlign: "left", fontFamily: "inherit", padding: "12px", borderRadius: "10px", cursor: "pointer", border: `2px solid ${isSelected ? "#0d9488" : "#e2e8f0"}`,
                        backgroundColor: isSelected ? "#f0fdfa" : "white", display: "flex", alignItems: "flex-start", gap: "10px", transition: "all 0.2s"
                      }}
                    >
                      <div style={{ padding: "8px", backgroundColor: isSelected ? "#ccfbf1" : "#f1f5f9", borderRadius: "8px", color: isSelected ? "#0f766e" : "#64748b" }}>
                        <Icon size={18} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: "13px", fontWeight: 700, color: isSelected ? "#0f172a" : "#334155" }}>{opt.label}</span>
                          {isSelected && <CheckCircle2 size={16} color="#0d9488" />}
                        </div>
                        <span style={{ fontSize: "11px", color: "#64748b", lineHeight: 1.4, display: "block", marginTop: "2px" }}>{opt.desc}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
              <p role="status" style={{ margin: "8px 0 0", color: "#0f766e", fontSize: 12, fontWeight: 650 }}>
                Sektor dipilih: {SEKTOR_OPTIONS.find((option) => option.id === form.sektor)?.label || "Belum dipilih"}
              </p>
            </div>

            {/* ✅ VOLUME AIR */}
            {form.sektor === "lainnya" && (
              <div>
                <label htmlFor="keterangan-sektor-lainnya" style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>
                  Jelaskan kebutuhan sektor lainnya <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <textarea
                  id="keterangan-sektor-lainnya"
                  rows={3}
                  value={form.keterangan_sektor}
                  onChange={(event) => setForm((prev) => ({ ...prev, keterangan_sektor: event.target.value }))}
                  placeholder="Contoh: kebutuhan air untuk sekolah, fasilitas umum, atau kondisi lain yang belum tercakup di atas."
                  style={{ width: "100%", boxSizing: "border-box", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "14px", outline: "none", resize: "vertical" }}
                />
              </div>
            )}

            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Volume Air Bersih yang Dimohon <span style={{ color: "#ef4444" }}>*</span></label>
              <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                <div style={{ padding: "12px 14px", backgroundColor: "#f1f5f9", borderRight: "1px solid #e2e8f0" }}><Droplets size={18} color="#3b82f6" /></div>
                <input 
                  type="text" inputMode="numeric"
                  value={Number(form.volume_air || 0).toLocaleString('id-ID')}
                  onChange={(e) => setForm({ ...form, volume_air: Number(e.target.value.replace(/\D/g, '')) })}
                  style={{ width: "100%", backgroundColor: "transparent", fontSize: "14px", fontWeight: 600, padding: "12px", outline: "none", border: "none" }} 
                />
                <div style={{ padding: "12px 14px", backgroundColor: "#f1f5f9", borderLeft: "1px solid #e2e8f0", fontSize: "12px", fontWeight: 700, color: "#64748b" }}>LITER</div>
              </div>
              <p style={{ fontSize: "11px", color: "#64748b", marginTop: "6px", margin: 0 }}>1 Tangki Standar = 5.000 Liter</p>
            </div>

            <div>
              <ImageUploadField files={fotos} onFilesChange={setFotos} />
            </div>
          </div>

          {/* KARTU KANAN: PETA & ALAMAT */}
          <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "32px", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #f1f5f9", paddingBottom: "16px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#0f172a", fontWeight: 700, fontSize: "16px" }}>
                  <div style={{ padding: "8px", backgroundColor: "#eff6ff", borderRadius: "8px" }}><MapPin size={20} color="#2563eb" /></div>
                  Penetapan Titik Lokasi Dropping
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>Klik pada peta untuk menandai lokasi penurunan air</div>
              </div>
            </div>

            {linkedReport ? <div style={{ padding: 16, border: "1px solid #bfdbfe", borderRadius: 12, background: "#eff6ff", color: "#1e3a8a", lineHeight: 1.6 }}><strong>Lokasi mengikuti laporan kekeringan</strong><div>Nomor tiket: {linkedReport.ticket}</div><div>{linkedReport.address || `Kec. ${wilayah.kecamatan}, Desa ${wilayah.desa}`}</div></div> : <div style={{ width: "100%", height: "350px", borderRadius: "12px", overflow: "hidden", border: "1px solid #e2e8f0", position: "relative" }}><PetaFormLokasi lokasi={form.lokasi} onLocationSelect={handleLocationSelect} /></div>}

            <div style={{ backgroundColor: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "12px", padding: "16px" }}>
              <p style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: 0 }}>
                {form.lokasi ? `Kec. ${wilayah.kecamatan}, Desa ${wilayah.desa}` : "Belum ada lokasi terpilih"}
              </p>
              <p style={{ fontSize: "12px", color: "#64748b", marginTop: "4px", margin: 0 }}>
                {form.lokasi ? `Koordinat: ${form.lokasi[0].toFixed(5)}, ${form.lokasi[1].toFixed(5)}` : "Silakan klik pada peta untuk menandai lokasi."}
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginTop: "8px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Alamat <span style={{ color: "#ef4444" }}>*</span></label>
                <div style={{ position: "relative" }}>
                  <div style={{ position: "absolute", top: 0, bottom: 0, left: "14px", display: "flex", alignItems: "center", pointerEvents: "none" }}><Home size={16} color="#94a3b8" /></div>
                  <input type="text" placeholder="Cth: Dusun Krajan" value={form.dusun} readOnly={Boolean(linkedReport)} onChange={(e) => setForm({ ...form, dusun: e.target.value })} style={{ width: "100%", backgroundColor: linkedReport ? "#f1f5f9" : "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px 12px 40px", outline: "none" }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>RT / RW</label>
                <input type="text" placeholder="Cth: 001/002" value={form.rtrw} readOnly={Boolean(linkedReport)} onChange={(e) => setForm({ ...form, rtrw: e.target.value })} style={{ width: "100%", backgroundColor: linkedReport ? "#f1f5f9" : "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px", outline: "none" }} />
              </div>
            </div>

            {!linkedReport && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "auto" }}>
              <button type="button" onClick={ambilLokasiSaya} disabled={isLocating} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", backgroundColor: isLocating ? "#e2e8f0" : "#eff6ff", color: isLocating ? "#94a3b8" : "#1d4ed8", fontWeight: "bold", fontSize: "13px", padding: "12px", borderRadius: "8px", border: "1px solid #bfdbfe", cursor: isLocating ? "not-allowed" : "pointer" }}>
                {isLocating ? <Loader2 size={16} className="animate-spin" /> : <Crosshair size={16} />} 
                {isLocating ? "Mencari..." : "Pusatkan ke Saya"}
              </button>
              <button type="button" onClick={() => { setForm((f) => ({ ...f, lokasi: null, id_desa: "" })); setWilayah({ kecamatan: "-", desa: "-" }); setErrorMsg(null); }} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", backgroundColor: "#f9fafb", color: "#374151", fontWeight: "bold", fontSize: "13px", padding: "12px", borderRadius: "8px", border: "1px solid #e5e7eb", cursor: "pointer" }}>
                <RefreshCw size={16} /> Reset Marker
              </button>
            </div>}
          </div>
        </div>

        {/* BARIS BAWAH PERSETUJUAN */}
        <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)", padding: "24px 32px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "24px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "16px", maxWidth: "700px" }}>
            <input type="checkbox" id="persetujuan" checked={isChecked} onChange={(e) => setIsChecked(e.target.checked)} style={{ marginTop: "4px", width: "20px", height: "20px", cursor: "pointer", accentColor: "#0d9488" }} />
            <label htmlFor="persetujuan" style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, cursor: "pointer" }}>
              <span style={{ fontWeight: 600, color: "#0f172a", display: "block", marginBottom: "4px" }}>Pernyataan Kebenaran Data</span>
              Saya menyatakan data permohonan dropping air ini adalah benar dan dapat dipertanggungjawabkan.
            </label>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "16px", width: "100%", maxWidth: "320px", justifyContent: "flex-end" }}>
            <Link href="/" style={{ flex: 1, textAlign: "center", padding: "12px 24px", fontSize: "14px", fontWeight: 600, color: "#ef4444", backgroundColor: "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", textDecoration: "none" }}>Batal</Link>
            <button onClick={handleSubmit} disabled={!isChecked || submitting || (followupRequested && !linkedReport)} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "12px 24px", fontSize: "14px", fontWeight: 600, color: "#ffffff", backgroundColor: isChecked && !submitting && (!followupRequested || linkedReport) ? "#0d9488" : "#cbd5e1", borderRadius: "10px", border: "none", cursor: isChecked && !submitting && (!followupRequested || linkedReport) ? "pointer" : "not-allowed" }}>
              <Send size={18} /> {submitting ? "Mengirim..." : "Kirim Pengajuan"}
            </button>
          </div>
        </div>

        {errorMsg && <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "12px 16px", borderRadius: "8px", fontSize: "13px" }}>{errorMsg}</div>}
        {successMsg && <div style={{ backgroundColor: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "12px 16px", borderRadius: "8px", fontSize: "13px" }}>{successMsg}</div>}
      </div>
      <ModalPopup isOpen={Boolean(ownerWarning)} onClose={() => setOwnerWarning("")} title={ownerWarning} type="error" />
    </div>
  );
}
