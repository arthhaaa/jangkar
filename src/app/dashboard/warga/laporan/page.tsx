"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  FileText, User, Phone, Clock, UploadCloud, MapPin, Crosshair, RefreshCw, Send,
} from "lucide-react";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#f3f4f6" }}>
      <p style={{ color: "#6b7280", fontSize: "14px" }}>Memuat Peta...</p>
    </div>
  ),
});

type Wilayah = { kecamatan: string; desa: string; akurasi: string };

export default function WargaLaporanPage() {
  const [isChecked, setIsChecked] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [isLoadingUser, setIsLoadingUser] = useState(true);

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
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = {
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    };
    setCurrentTime(now.toLocaleDateString("id-ID", options) + " WIB");
  }, []);

  useEffect(() => {
    async function fetchUserData() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const response = await res.json();
          const user = response.data?.user ?? response.data ?? response.user;

          if (user) {
            let phoneNumber = user.no_hp || "";
            phoneNumber = phoneNumber.replace(/^0/, "").replace(/^\+?62/, "");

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
      const res = await fetch(`/api/v1/wilayah/resolve?lat=${lat}&lng=${lng}`);
      const data = await res.json();
      const result = data.data || data; // Handle format response Laravel

      setWilayah({
        kecamatan: result.kecamatan || result.nama_kecamatan || "Tidak Diketahui",
        desa: result.desa || result.nama_desa || "Tidak Diketahui",
        akurasi: "99.0",
      });
      if (result.id_desa) setForm((f) => ({ ...f, id_desa: result.id_desa }));
    } catch {
      setWilayah({ kecamatan: "Di Luar Jember", desa: "Titik terlalu jauh", akurasi: "0" });
    }
  };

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
        resolveWilayah(lat, lng);
      },
      (err) => setErrorMsg("Gagal mengambil lokasi: " + err.message)
    );
  };

  const handleMapClick = (latlng: { lat: number; lng: number }) => {
    setForm((f) => ({ ...f, lokasi: [latlng.lat, latlng.lng] }));
    resolveWilayah(latlng.lat, latlng.lng);
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!form.nama_pelapor.trim()) return setErrorMsg("Nama pelapor wajib diisi.");
    if (!form.kontak_pelapor.trim()) return setErrorMsg("Kontak wajib diisi.");
    if (!form.deskripsi.trim()) return setErrorMsg("Deskripsi wajib diisi.");
    if (!form.lokasi) return setErrorMsg("Silakan tandai lokasi di peta.");
    if (fotos.length === 0) return setErrorMsg("Minimal 1 foto wajib diunggah.");
    if (!isChecked) return setErrorMsg("Anda harus menyetujui pernyataan kebenaran data.");

    const alamat_lokasi = [form.dusun, form.rtrw].filter(Boolean).join(", ");
    const fd = new FormData();
    fd.append("nama_pelapor", form.nama_pelapor.trim());
    fd.append("kontak_pelapor", `+62${form.kontak_pelapor.trim()}`);
    fd.append("deskripsi", form.deskripsi.trim());
    if (form.id_desa) fd.append("id_desa", form.id_desa); 
    fd.append("alamat_lokasi", alamat_lokasi);
    
    fd.append("lokasi[type]", "Point");
    fd.append("lokasi[coordinates][0]", form.lokasi[1].toString()); 
    fd.append("lokasi[coordinates][1]", form.lokasi[0].toString()); 
    fotos.forEach((f) => fd.append("fotos[]", f));

    setSubmitting(true);
    try {   
      // ✅ Panggil jembatan Next.js (pastikan tidak ada double slash)
      const res = await fetch(`/api/laporan/kekeringan`, {
        method: "POST",
        body: fd,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Gagal mengirim laporan.");

      setSuccessMsg("Laporan berhasil dikirim!");
      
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
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        paddingTop: "140px",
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
                <span style={{ fontSize: "11px", color: "#94a3b8", fontStyle: "italic" }}>Dapat diubah</span>
              </div>
              <div style={{ position: "relative" }}>
                <div style={{ position: "absolute", top: 0, bottom: 0, left: "14px", display: "flex", alignItems: "center", pointerEvents: "none" }}><User size={18} color="#94a3b8" /></div>
                <input 
                  type="text" 
                  placeholder={isLoadingUser ? "Memuat nama..." : "Nama Lengkap"} 
                  value={form.nama_pelapor} 
                  onChange={(e) => setForm({ ...form, nama_pelapor: e.target.value })} 
                  disabled={isLoadingUser}
                  style={{ width: "100%", backgroundColor: isLoadingUser ? "#f1f5f9" : "#f8fafc", border: "1px solid #e2e8f0", fontSize: "14px", borderRadius: "10px", padding: "12px 14px 12px 42px", outline: "none", color: "#0f172a" }} 
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "6px", display: "block" }}>Kontak WA <span style={{ color: "#ef4444" }}>*</span></label>
                <div style={{ display: "flex", alignItems: "center", backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: "6px", borderRight: "1px solid #e2e8f0", backgroundColor: "#f1f5f9" }}><Phone size={16} color="#64748b" /><span style={{ fontSize: "14px", fontWeight: 600, color: "#475569" }}>+62</span></div>
                  <input 
                    type="text" 
                    placeholder="81234567890" 
                    value={form.kontak_pelapor} 
                    onChange={(e) => setForm({ ...form, kontak_pelapor: e.target.value.replace(/\D/g, "") })} 
                    style={{ width: "100%", backgroundColor: "transparent", fontSize: "14px", padding: "12px", outline: "none", border: "none" }} 
                  />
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