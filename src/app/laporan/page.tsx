"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  FileText, User, Phone, Clock, UploadCloud, CheckCircle2,
  MapPin, Crosshair, RefreshCw, Send, Map,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import apiClient from "@/services/api-client";

// 1. PetaInteraktif (dynamic import, no SSR)
const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#f3f4f6" }}>
      <p style={{ color: "#6b7280", fontSize: "14px" }}>Memuat Peta...</p>
    </div>
  ),
});

type Wilayah = { kecamatan: string; desa: string; akurasi: string };

export default function LaporanPage() {
  const router = useRouter();
  const [isChecked, setIsChecked] = useState(false);
  const [currentTime, setCurrentTime] = useState("");

  // ✅ PERBAIKAN: form.lokasi sekarang menyimpan [lat, lng] (format Leaflet)
  const [form, setForm] = useState({
    nama_pelapor: "",
    kontak_pelapor: "",
    deskripsi: "",
    kecamatan: "",
    id_desa: "",
    dusun: "",
    rtrw: "",
    lokasi: null as [number, number] | null, // [lat, lng]
  });

  const [wilayah, setWilayah] = useState<Wilayah>({ kecamatan: "-", desa: "-", akurasi: "0" });
  const [fotos, setFotos] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    };
    setCurrentTime(now.toLocaleDateString("id-ID", options) + " WIB");
  }, []);

  // FUNGSI UNTUK MENDETEKSI WILAYAH
  const getLocationName = async (lat: number, lng: number) => {
    setWilayah({ kecamatan: "Memuat...", desa: "...", akurasi: "0" });
    try {
      const res = await apiClient.get(`/v1/wilayah/resolve?lat=${lat}&lng=${lng}`);
      const data = res.data.data || res.data;

      if (data) {
        setWilayah({
          kecamatan: data.kecamatan || data.nama_kecamatan || "Tidak Diketahui",
          desa: data.desa || data.nama_desa || "Tidak Diketahui",
          akurasi: "99.0",
        });
        if (data.id_desa) setForm((f) => ({ ...f, id_desa: data.id_desa }));
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message;
      setWilayah({
        kecamatan: errorMessage ? "Di Luar Jember" : "Gagal",
        desa: errorMessage ? "Titik terlalu jauh." : "Gagal memuat",
        akurasi: "0",
      });
    }
  };

  // ✅ PERBAIKAN: simpan sebagai [lat, lng] agar cocok dengan PetaInteraktif
  const handleMapClick = (latlng: { lat: number; lng: number }) => {
    setForm((f) => ({ ...f, lokasi: [latlng.lat, latlng.lng] }));
    getLocationName(latlng.lat, latlng.lng);
  };

  // ✅ PERBAIKAN: simpan sebagai [lat, lng]
  const ambilLokasiSaya = () => {
    if (!navigator.geolocation) {
      setErrorMsg("Browser tidak mendukung geolokasi.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setForm((f) => ({ ...f, lokasi: [lat, lng] }));
        getLocationName(lat, lng);
      },
      (err) => setErrorMsg("Gagal mengambil lokasi: " + err.message)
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
    if (fotos.length === 0) return setErrorMsg("Minimal 1 foto wajib diunggah.");
    if (!isChecked) return setErrorMsg("Anda harus menyetujui pernyataan kebenaran data.");

    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/auth/login');
      return;
    }

    const alamat_lokasi = [form.dusun, form.rtrw].filter(Boolean).join(", ");
    const fd = new FormData();
    fd.append("nama_pelapor", form.nama_pelapor.trim());
    fd.append("kontak_pelapor", form.kontak_pelapor.trim());
    fd.append("deskripsi", form.deskripsi.trim());
    fd.append("id_desa", form.id_desa);
    fd.append("alamat_lokasi", alamat_lokasi);
    // ✅ PERBAIKAN: GeoJSON butuh [lng, lat], sedangkan form.lokasi = [lat, lng]
    fd.append(
      "lokasi",
      JSON.stringify({
        type: "Point",
        coordinates: [form.lokasi[1], form.lokasi[0]],
      })
    );
    fotos.forEach((f) => fd.append("fotos[]", f));

    setSubmitting(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL;
      const res = await fetch(`${API_URL}/v1/laporan-kekeringan`, {
        method: "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        body: fd,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Gagal mengirim laporan.");

      setSuccessMsg("Laporan berhasil dikirim!");
      setForm({ nama_pelapor: "", kontak_pelapor: "", deskripsi: "", kecamatan: "", id_desa: "", dusun: "", rtrw: "", lokasi: null });
      setWilayah({ kecamatan: "-", desa: "-", akurasi: "0" });
      setFotos([]);
      setIsChecked(false);
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh", width: "100%", paddingTop: "120px", paddingBottom: "60px", paddingLeft: "20px", paddingRight: "20px", position: "relative",
        backgroundImage: "url('/images/background.png')", backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed", fontFamily: "sans-serif",
      }}
    >
      <Navbar />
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
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Waktu Registrasi</label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px 14px", gap: "10px" }}><Clock size={16} color="#94a3b8" /><span style={{ fontSize: "13px", color: "#334155", fontWeight: 500 }}>{currentTime}</span></div>
              </div>
            </div>

            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Deskripsi Masalah <span style={{ color: "#ef4444" }}>*</span></label>
              <textarea placeholder="Jelaskan kondisi kekeringan..." rows={4} value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} style={{ width: "100%", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "14px", outline: "none", resize: "none" }} />
            </div>

            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "8px", display: "block" }}>Dokumentasi Foto <span style={{ color: "#ef4444" }}>*</span></label>
              <input id="file-input" type="file" accept="image/*" multiple onChange={(e) => setFotos(Array.from(e.target.files ?? []))} style={{ display: "none" }} />
              <label htmlFor="file-input" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", backgroundColor: "#f8fafc", border: "2px dashed #cbd5e1", borderRadius: "12px", padding: "16px", cursor: "pointer" }}>
                <UploadCloud size={20} color="#2563eb" />
                <span style={{ fontSize: "14px", fontWeight: 600, color: "#1e293b" }}>{fotos.length > 0 ? `${fotos.length} Foto Dipilih` : "Klik untuk upload foto"}</span>
              </label>
            </div>
          </div>

          {/* KARTU KANAN: PETA */}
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

            <div style={{ position: "relative", width: "100%", flex: 1, minHeight: "500px", borderRadius: "12px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
              <PetaInteraktif
                role="warga"
                targetLocation={form.lokasi}
                onMapClick={handleMapClick}
              />
            </div>

            <div style={{ backgroundColor: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "12px", padding: "16px" }}>
              <p style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", margin: 0 }}>
                {form.lokasi ? `Kec. ${wilayah.kecamatan}, Desa ${wilayah.desa}` : "Belum ada lokasi terpilih"}
              </p>
              {/* ✅ PERBAIKAN: tampilkan [lat, lng] dengan urutan yang benar */}
              <p style={{ fontSize: "12px", color: "#64748b", marginTop: "4px", margin: 0 }}>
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

        {/* BARIS BAWAH PERSETUJUAN */}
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