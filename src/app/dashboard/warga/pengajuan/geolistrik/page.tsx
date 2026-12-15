"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import ImageUploadField from "@/components/ImageUploadField";
import ModalPopup from "@/components/ModalPopup";
import { loadApprovedDroughtReport, type ApprovedDroughtReport } from "@/lib/approved-drought-followup";
import { showPopupNotification } from "@/lib/popup-notifications";
import {
  FileText, User, Phone, Clock, MapPin, Crosshair, RefreshCw, Send, Home, Loader2, Map
} from "lucide-react";
import { toApiErrorInfo } from '@/lib/api-error-info';


// Import Peta (Menggunakan PetaFormLokasi yang sudah kita buat sebelumnya)
const PetaFormLokasi = dynamic(() => import("@/components/PetaFormLokasi"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", minHeight: "350px", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#f3f4f6", borderRadius: "12px" }}>
      <Loader2 className="animate-spin" size={24} color="#2563eb" />
    </div>
  ),
});

type Wilayah = { kecamatan: string; desa: string };

const isOwnerWarning = (message: string) => /bukan pemilik laporan|akun ini bukan pemilik|kepemilikan titik laporan/i.test(message);

export default function PengajuanGeolistrikPage() {
  const [isChecked, setIsChecked] = useState(false);
  const [currentTime, setCurrentTime] = useState("");

  // State Form disesuaikan untuk Geolistrik
  const [form, setForm] = useState({
    nama_pemohon: "",
    kontak_pemohon: "",
    deskripsi_kebutuhan: "", // Deskripsi keperluan air (misal: untuk sumur bor, irigasi, dll)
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

  useEffect(() => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    };
    setCurrentTime(now.toLocaleDateString("id-ID", options) + " WIB");
  }, []);

  // Fungsi Peta (Sama seperti form sebelumnya)
  const handleLocationSelect = (
    lat: number, 
    lng: number, 
    dataWilayah: { id_desa: string; kecamatan: string; desa: string } | null
  ) => {
    if (dataWilayah && dataWilayah.id_desa) {
      setForm((prev) => ({
        ...prev,
        lokasi: [lat, lng],
        id_desa: dataWilayah.id_desa,
        kecamatan: dataWilayah.kecamatan,
      }));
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
          const message = "Gagal mendeteksi wilayah. Pastikan koneksi internet stabil."; setErrorMsg(message); showPopupNotification('error', message);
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

    // Validasi
    if (!form.nama_pemohon.trim()) return setErrorMsg("Nama pemohon wajib diisi.");
    if (!form.kontak_pemohon.trim()) return setErrorMsg("Kontak WhatsApp wajib diisi.");
    if (form.kontak_pemohon.length > 13) return setErrorMsg("Kontak WhatsApp maksimal 13 angka.");
    if (!form.deskripsi_kebutuhan.trim()) return setErrorMsg("Deskripsi kebutuhan wajib diisi.");
    if (!form.id_desa) return setErrorMsg("Desa wajib dipilih (pastikan titik berada di dalam Jember).");
    if (!form.lokasi) return setErrorMsg("Silakan tandai lokasi di peta.");
    if (!form.dusun.trim()) return setErrorMsg("Nama Dusun/Jalan wajib diisi.");
    if (fotos.length === 0) return setErrorMsg("Minimal 1 foto kondisi lokasi wajib diunggah.");
    if (!isChecked) return setErrorMsg("Anda harus menyetujui pernyataan kebenaran data.");

    const alamat_lokasi = [form.dusun, form.rtrw].filter(Boolean).join(", ");
    
    const fd = new FormData();
    // Kirim field sesuai kontrak POST /api/v1/laporan-geolistrik.
    fd.append("deskripsi", form.deskripsi_kebutuhan.trim());
    fd.append("id_desa", form.id_desa);
    fd.append("alamat_lokasi", alamat_lokasi);
    if (linkedReport) fd.append("laporan_kekeringan_id", linkedReport.id);
    
    // Mengirim format koordinat (Sesuaikan dengan validasi backend, misal butuh array)
    fd.append("lokasi[type]", "Point");
    fd.append("lokasi[coordinates][0]", String(form.lokasi[1])); // Longitude
    fd.append("lokasi[coordinates][1]", String(form.lokasi[0])); // Latitude

    fotos.forEach((f) => fd.append("foto[]", f));

    setSubmitting(true);
    try {
      const res = await fetch('/api/laporan/geolistrik', {
        method: "POST", 
        headers: { Accept: "application/json" },
        body: fd 
      });
      
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Gagal mengirim pengajuan.");

      setSuccessMsg("Pengajuan Geolistrik berhasil dikirim! Tim kami akan segera memverifikasi.");
      showPopupNotification('success', "Pengajuan Geolistrik berhasil dikirim! Tim kami akan segera memverifikasi.");
      setForm({ nama_pemohon: "", kontak_pemohon: "", deskripsi_kebutuhan: "", kecamatan: "", id_desa: "", dusun: "", rtrw: "", lokasi: null });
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

  return (
    <div style={{ minHeight: "100vh", width: "100%", paddingTop: "120px", paddingBottom: "60px", paddingLeft: "20px", paddingRight: "20px", position: "relative", backgroundImage: "url('/images/background.png')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed", fontFamily: "sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(255, 255, 255, 0.4)", pointerEvents: "none" }} />

      <div style={{ position: "relative", maxWidth: "1240px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px", zIndex: 10 }}>
        
        {/* Header Judul Halaman */}
        <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", padding: "20px 32px", boxShadow: "0 4px 15px rgba(0,0,0,0.05)" }}>
          <h1 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: 0 }}>Form Pengajuan Geolistrik</h1>
          <p style={{ fontSize: "14px", color: "#64748b", margin: "4px 0 0 0" }}>Ajukan survei pencarian sumber air tanah (geolistrik) untuk wilayah Anda.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "24px", alignItems: "stretch" }}>
          
          {/* KARTU KIRI: FORM IDENTITAS & KEBUTUHAN */}
          <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "32px", display: "flex", flexDirection: "column", gap: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #f1f5f9", paddingBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#0f172a", fontWeight: 700, fontSize: "16px" }}>
                <div style={{ padding: "8px", backgroundColor: "#eff6ff", borderRadius: "8px" }}><FileText size={20} color="#2563eb" /></div>
                Identitas & Kebutuhan
              </div>
            </div>

            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Nama Pemohon <span style={{ color: "#ef4444" }}>*</span></label>
              <div style={{ position: "relative" }}>
                <div style={{ position: "absolute", top: 0, bottom: 0, left: "14px", display: "flex", alignItems: "center", pointerEvents: "none" }}><User size={18} color="#94a3b8" /></div>
                <input type="text" placeholder="Nama Lengkap" value={form.nama_pemohon} onChange={(e) => setForm({ ...form, nama_pemohon: e.target.value })} style={{ width: "100%", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px 12px 42px", outline: "none" }} />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Kontak WhatsApp <span style={{ color: "#ef4444" }}>*</span></label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: "6px", borderRight: "1px solid #e2e8f0", backgroundColor: "#f1f5f9" }}><Phone size={16} color="#64748b" /><span style={{ fontSize: "14px", fontWeight: 600, color: "#475569" }}>+62</span></div>
                  <input type="tel" inputMode="numeric" maxLength={13} placeholder="81234567890" value={form.kontak_pemohon} onChange={(e) => setForm({ ...form, kontak_pemohon: e.target.value.replace(/\D/g, "").slice(0, 13) })} style={{ width: "100%", backgroundColor: "transparent", fontSize: "14px", padding: "12px", outline: "none", border: "none" }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Waktu pengajuan</label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px 14px", gap: "10px" }}><Clock size={16} color="#94a3b8" /><span style={{ fontSize: "13px", color: "#334155", fontWeight: 500 }}>{currentTime}</span></div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Tujuan / Deskripsi Kebutuhan <span style={{ color: "#ef4444" }}>*</span></label>
              <textarea placeholder="Jelaskan untuk apa air tanah ini dibutuhkan (cth: Sumur Bor Warga, Irigasi Sawah, Peternakan, dll)..." rows={3} value={form.deskripsi_kebutuhan} onChange={(e) => setForm({ ...form, deskripsi_kebutuhan: e.target.value })} style={{ width: "100%", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "14px", outline: "none", resize: "none" }} />
            </div>

            <div>
              <ImageUploadField files={fotos} onFilesChange={setFotos} label="Foto Kondisi Lokasi" />
            </div>
          </div>

          {/* KARTU KANAN: PETA & ALAMAT */}
          <div style={{ backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "32px", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #f1f5f9", paddingBottom: "16px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#0f172a", fontWeight: 700, fontSize: "16px" }}>
                  <div style={{ padding: "8px", backgroundColor: "#eff6ff", borderRadius: "8px" }}><MapPin size={20} color="#2563eb" /></div>
                  Penetapan Titik Geolistrik
                </div>
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>Klik pada peta untuk menandai rencana titik pengeboran</div>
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
              Saya menyatakan data pengajuan ini adalah benar dan bersedia mengikuti seluruh proses survei yang ditetapkan.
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
