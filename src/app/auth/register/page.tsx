"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Mail,
  User,
  Lock,
  Eye,
  EyeOff,
  CreditCard,
  Home,
  Phone,
  Users,
  MapPin,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";

// Import peta secara dinamis (client-only)
const LocationMap = dynamic(() => import("@/components/LocationMap"), {
  ssr: false,
  loading: () => <div className="map-loading">Memuat peta...</div>,
});

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    email: "",
    nama: "",
    password: "",
    passwordConfirm: "", // <-- FIELD BARU: konfirmasi password
    nik: "",
    alamat: "",
    noHp: "",
    lokasi: "",
  });

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState("");
  const [success, setSuccess] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  // === Update field ===
  const handleChange = (field: string, value: string) => {
    setForm({ ...form, [field]: value });
    setErrors({ ...errors, [field]: "" });
    setGlobalError("");
  };

  // === Fungsi ambil lokasi GPS ===
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Browser Anda tidak mendukung geolokasi.");
      return;
    }

    setLoadingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const lokasi = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

        setForm({ ...form, lokasi });
        setCoords({ lat, lng });
        setErrors({ ...errors, lokasi: "" });
        setLoadingLocation(false);
      },
      (error) => {
        setLoadingLocation(false);
        if (error.code === error.PERMISSION_DENIED) {
          alert("Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda.");
        } else {
          alert("Gagal mengambil lokasi. Coba lagi.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // === Validasi form ===
  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!form.email) newErrors.email = "Email wajib diisi.";
    else if (!form.email.includes("@")) newErrors.email = "Format email tidak valid.";

    if (!form.nama) newErrors.nama = "Nama panjang wajib diisi.";
    else if (form.nama.length < 3) newErrors.nama = "Nama minimal 3 karakter.";

    if (!form.password) newErrors.password = "Password wajib diisi.";
    else if (form.password.length < 6) newErrors.password = "Password minimal 6 karakter.";

    // Validasi konfirmasi password
    if (!form.passwordConfirm) {
      newErrors.passwordConfirm = "Konfirmasi password wajib diisi.";
    } else if (form.password !== form.passwordConfirm) {
      newErrors.passwordConfirm = "Password dan konfirmasi tidak sama.";
    }

    if (!form.nik) newErrors.nik = "NIK wajib diisi.";
    else if (!/^\d{16}$/.test(form.nik)) newErrors.nik = "NIK harus 16 digit angka.";

    if (!form.alamat) newErrors.alamat = "Alamat wajib diisi.";

    if (!form.noHp) newErrors.noHp = "No. HP wajib diisi.";
    else if (!/^\d{10,13}$/.test(form.noHp)) newErrors.noHp = "No. HP harus 10-13 digit angka.";

    if (!form.lokasi) newErrors.lokasi = "Lokasi wajib diambil.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // === Submit: Buka popup konfirmasi ===
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError("");
    setSuccess("");

    if (!validate()) return;

    setShowConfirm(true);
  };

  // === Konfirmasi data sudah benar → Kirim ke API ===
  const handleConfirmSave = async () => {
    setShowConfirm(false);
    setGlobalError("");
    setLoading(true);

    try {
      const payload = {
        email: form.email,
        nama_panjang: form.nama,
        password: form.password,
        password_confirmation: form.passwordConfirm, // <-- KIRIM KE BACKEND
        nik: form.nik,
        alamat: form.alamat,
        no_hp: form.noHp,
        id_role: "wrg", // Otomatis warga
        lokasi: coords
          ? { type: "Point", coordinates: [coords.lng, coords.lat] }
          : null,
      };

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        const errorMsg =
          data.message ??
          (data.errors ? Object.values(data.errors).flat().join(", ") : null) ??
          "Gagal mendaftar.";

        setGlobalError(errorMsg);
        setLoading(false);
        return;
      }

      setSuccess("Registrasi berhasil! Mengarahkan ke login...");

      setTimeout(() => {
        router.push("/auth/login");
      }, 1500);
    } catch (err) {
      console.error("Register error:", err);
      setGlobalError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      {/* === KIRI: FORM === */}
      <div className="register-left">
        <div className="register-card">
          <h1>REGISTRASI</h1>

          {globalError && <div className="alert alert-error">{globalError}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit} className="register-form">
            {/* Email */}
            <div className="form-group">
              <div className="input-with-icon">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  placeholder="Masukkan Email Anda"
                  value={form.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                />
              </div>
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            {/* Nama Panjang */}
            <div className="form-group">
              <div className="input-with-icon">
                <User size={18} className="input-icon" />
                <input
                  type="text"
                  placeholder="Nama Panjang"
                  value={form.nama}
                  onChange={(e) => handleChange("nama", e.target.value)}
                />
              </div>
              {errors.nama && <span className="field-error">{errors.nama}</span>}
            </div>

            {/* Password */}
            <div className="form-group">
              <div className="input-with-icon password-input">
                <Lock size={18} className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={form.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            {/* Konfirmasi Password — FIELD BARU */}
            <div className="form-group">
              <div className="input-with-icon password-input">
                <Lock size={18} className="input-icon" />
                <input
                  type={showPasswordConfirm ? "text" : "password"}
                  placeholder="Konfirmasi Password"
                  value={form.passwordConfirm}
                  onChange={(e) => handleChange("passwordConfirm", e.target.value)}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                >
                  {showPasswordConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.passwordConfirm && (
                <span className="field-error">{errors.passwordConfirm}</span>
              )}
            </div>

            {/* NIK */}
            <div className="form-group">
              <div className="input-with-icon">
                <CreditCard size={18} className="input-icon" />
                <input
                  type="text"
                  placeholder="NIK"
                  maxLength={16}
                  value={form.nik}
                  onChange={(e) =>
                    handleChange("nik", e.target.value.replace(/\D/g, ""))
                  }
                />
              </div>
              {errors.nik && <span className="field-error">{errors.nik}</span>}
            </div>

            {/* Alamat */}
            <div className="form-group">
              <div className="input-with-icon">
                <Home size={18} className="input-icon" />
                <input
                  type="text"
                  placeholder="Alamat"
                  value={form.alamat}
                  onChange={(e) => handleChange("alamat", e.target.value)}
                />
              </div>
              {errors.alamat && <span className="field-error">{errors.alamat}</span>}
            </div>

            {/* No HP */}
            <div className="form-group">
              <div className="input-with-icon">
                <Phone size={18} className="input-icon" />
                <input
                  type="text"
                  placeholder="No. HP"
                  maxLength={13}
                  value={form.noHp}
                  onChange={(e) =>
                    handleChange("noHp", e.target.value.replace(/\D/g, ""))
                  }
                />
              </div>
              {errors.noHp && <span className="field-error">{errors.noHp}</span>}
            </div>

            {/* Lokasi GPS */}
            <div className="form-group">
              <label className="form-label">Lokasi Anda</label>
              <div className="input-with-icon location-input">
                <input
                  type="text"
                  placeholder="Klik tombol untuk mengambil lokasi"
                  value={form.lokasi}
                  readOnly
                />
                <button
                  type="button"
                  className="btn-location"
                  onClick={handleGetLocation}
                  disabled={loadingLocation}
                >
                  {loadingLocation ? "⏳ Mencari..." : "📍 Ambil Lokasi"}
                </button>
              </div>
              {errors.lokasi && <span className="field-error">{errors.lokasi}</span>}
            </div>

            {/* Peta OSM — muncul setelah lokasi diambil */}
            {coords && (
              <div className="form-group">
                <LocationMap
                  lat={coords.lat}
                  lng={coords.lng}
                  label={form.nama || "Lokasi Anda"}
                />
              </div>
            )}

            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? "MEMPROSES..." : "SIMPAN"}
            </button>

            <div className="login-links">
              <p>
                Sudah punya akun?{" "}
                <Link href="/auth/login" className="link-bold">
                  Login Sekarang
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>

      {/* === KANAN: PANEL INFO === */}
      <div className="login-right">
        <div className="info-card">
          <div className="info-item">
            <div className="info-icon icon-teal">
              <MapPin size={20} />
            </div>
            <div>
              <h3>Informasi Berbasis Lokasi</h3>
              <p>
                Informasi kekeringan disajikan berdasarkan lokasi sehingga
                kondisi di setiap wilayah lebih mudah dipahami.
              </p>
            </div>
          </div>

          <div className="info-item">
            <div className="info-icon icon-blue">
              <ClipboardList size={20} />
            </div>
            <div>
              <h3>Pelaporan Lebih Terstruktur</h3>
              <p>
                Informasi laporan kekeringan dapat disampaikan dan
                dikelola melalui satu sistem.
              </p>
            </div>
          </div>

          <div className="info-item">
            <div className="info-icon icon-orange">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3>Informasi Mitigasi</h3>
              <p>
                Informasi kegiatan mitigasi kekeringan dapat diakses
                melalui peta.
              </p>
            </div>
          </div>

          <div className="info-item">
            <div className="info-icon icon-green">
              <Users size={20} />
            </div>
            <div>
              <h3>Mendukung Koordinasi</h3>
              <p>
                Data laporan, pengajuan, dan hasil survei dapat menjadi
                informasi pendukung bagi pihak terkait.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* === POPUP KONFIRMASI === */}
      {showConfirm && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Konfirmasi Data</h3>
            <p>Apakah data yang Anda isi sudah benar?</p>

            <div className="modal-data">
              <div>
                <strong>Email:</strong> {form.email}
              </div>
              <div>
                <strong>Nama:</strong> {form.nama}
              </div>
              <div>
                <strong>NIK:</strong> {form.nik}
              </div>
              <div>
                <strong>Alamat:</strong> {form.alamat}
              </div>
              <div>
                <strong>No. HP:</strong> {form.noHp}
              </div>
              <div>
                <strong>Lokasi:</strong> {form.lokasi || "-"}
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-btn-cancel"
                onClick={() => setShowConfirm(false)}
                disabled={loading}
              >
                Batal
              </button>
              <button
                type="button"
                className="modal-btn modal-btn-confirm"
                onClick={handleConfirmSave}
                disabled={loading}
              >
                {loading ? "Menyimpan..." : "Ya, Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}