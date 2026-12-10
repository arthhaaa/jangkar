"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { showPopupNotification } from "@/lib/popup-notifications";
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
  CheckCircle2,
  XCircle,
} from "lucide-react";
import Navbar from "@/components/Navbar";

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
    passwordConfirm: "",
    nik: "",
    alamat: "",
    noHp: "",
    lokasi: "",
  });

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [pernyataan, setPernyataan] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState("");
  const [success, setSuccess] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (field: string, value: string) => {
    setForm({ ...form, [field]: value });
    setErrors({ ...errors, [field]: "" });
    setGlobalError("");
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      showPopupNotification('error', "Browser Anda tidak mendukung geolokasi.");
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
          showPopupNotification('error', "Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda lalu coba kembali.");
        } else {
          showPopupNotification('error', "Gagal mengambil lokasi. Coba lagi.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const getPasswordStrength = (pass: string) => {
    if (!pass)
      return {
        score: 0,
        label: "",
        color: "",
        checks: { length: false, upper: false, lower: false, number: false, symbol: false },
      };

    const checks = {
      length: pass.length >= 8,
      upper: /[A-Z]/.test(pass),
      lower: /[a-z]/.test(pass),
      number: /[0-9]/.test(pass),
      symbol: /[^A-Za-z0-9]/.test(pass),
    };

    const score = Object.values(checks).filter(Boolean).length;

    let label = "Sangat Lemah";
    let color = "#dc2626";
    if (score === 3) { label = "Cukup"; color = "#f59e0b"; }
    if (score === 4) { label = "Kuat"; color = "#10b981"; }
    if (score === 5) { label = "Sangat Kuat"; color = "#059669"; }

    return { score, label, color, checks };
  };

  const passwordStrength = getPasswordStrength(form.password);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.email) newErrors.email = "Email wajib diisi.";
    else if (!form.email.includes("@")) newErrors.email = "Format email tidak valid.";
    
    if (!form.nama) newErrors.nama = "Nama panjang wajib diisi.";
    else if (form.nama.length < 3) newErrors.nama = "Nama minimal 3 karakter.";

    if (!form.password) {
      newErrors.password = "Password wajib diisi.";
    } else if (passwordStrength.score < 5) {
      newErrors.password = "Password harus memenuhi semua kriteria (Kuat).";
    }

    if (!form.passwordConfirm) newErrors.passwordConfirm = "Konfirmasi password wajib diisi.";
    else if (form.password !== form.passwordConfirm)
      newErrors.passwordConfirm = "Password dan konfirmasi tidak sama.";

    if (!form.nik) newErrors.nik = "NIK wajib diisi.";
    else if (!/^\d{16}$/.test(form.nik)) newErrors.nik = "NIK harus 16 digit angka.";

    if (!form.alamat) newErrors.alamat = "Alamat wajib diisi.";

    // Validasi No HP
    if (!form.noHp) newErrors.noHp = "No. HP wajib diisi.";
    else if (form.noHp.length < 9) newErrors.noHp = "No. HP minimal 9 digit.";
    else if (form.noHp.length > 11) newErrors.noHp = "No. HP maksimal 11 digit.";

    if (!form.lokasi) newErrors.lokasi = "Lokasi wajib diambil.";
    if (!pernyataan) newErrors.pernyataan = "Pernyataan kebenaran wajib dicentang.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError("");
    setSuccess("");
    if (!validate()) return;
    setShowConfirm(true);
  };

  const handleConfirmSave = async () => {
    setShowConfirm(false);
    setGlobalError("");
    setLoading(true);
    try {
      // Ubah "8123456789" jadi "08123456789" agar diterima backend (max 13 karakter)
      let noHpForBackend = form.noHp;
      if (noHpForBackend.startsWith("8")) {
        noHpForBackend = "0" + noHpForBackend;
      }

      const payload = {
        email: form.email,
        nama_panjang: form.nama,
        password: form.password,
        password_confirmation: form.passwordConfirm,
        nik: form.nik,
        alamat: form.alamat,
        no_hp: noHpForBackend, //
        pernyataan_kebenaran: pernyataan, //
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
    <>
      <Navbar />

      <div className="register-page" style={{ paddingTop: 80 }}>
        {/* === KIRI: FORM === */}
        <div className="register-left">
          <div className="register-card">
            <h1>REGISTRASI</h1>

            {globalError && <div className="alert alert-error">{globalError}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            <form onSubmit={handleSubmit} className="register-form">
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

                {form.password && (
                  <div style={{ marginTop: 8, padding: "8px 12px", background: "#f9fafb", borderRadius: 6, border: "1px solid #e5e7eb" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 12 }}>
                      <span style={{ color: "#6b7280" }}>Kekuatan Password:</span>
                      <span style={{ fontWeight: 700, color: passwordStrength.color }}>{passwordStrength.label}</span>
                    </div>

                    <div style={{ width: "100%", height: 6, background: "#e5e7eb", borderRadius: 3, overflow: "hidden", marginBottom: 8 }}>
                      <div style={{ height: "100%", width: `${(passwordStrength.score / 5) * 100}%`, background: passwordStrength.color, transition: "all 0.3s ease" }} />
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, color: passwordStrength.checks.length ? "#10b981" : "#9ca3af" }}>
                        {passwordStrength.checks.length ? <CheckCircle2 size={14} /> : <XCircle size={14} />} Minimal 8 karakter
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, color: passwordStrength.checks.upper ? "#10b981" : "#9ca3af" }}>
                        {passwordStrength.checks.upper ? <CheckCircle2 size={14} /> : <XCircle size={14} />} Huruf besar (A-Z)
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, color: passwordStrength.checks.lower ? "#10b981" : "#9ca3af" }}>
                        {passwordStrength.checks.lower ? <CheckCircle2 size={14} /> : <XCircle size={14} />} Huruf kecil (a-z)
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, color: passwordStrength.checks.number ? "#10b981" : "#9ca3af" }}>
                        {passwordStrength.checks.number ? <CheckCircle2 size={14} /> : <XCircle size={14} />} Angka (0-9)
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, color: passwordStrength.checks.symbol ? "#10b981" : "#9ca3af" }}>
                        {passwordStrength.checks.symbol ? <CheckCircle2 size={14} /> : <XCircle size={14} />} Simbol (misal: !@#$%)
                      </div>
                    </div>
                  </div>
                )}

                {errors.password && <span className="field-error">{errors.password}</span>}
              </div>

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

              {/*FIX NO HP: Dibuat kotak manual tanpa class bawaan agar anti-nabrak */}
              <div className="form-group">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    border: "1px solid #cfcfcf",
                    borderRadius: "8px",
                    padding: "0 14px",
                    background: "#fff",
                    height: "48px", // Samakan dengan tinggi input lain
                  }}
                >
                  <Phone size={18} style={{ color: "#9ca3af", marginRight: "10px" }} />
                  <span style={{ color: "#374151", fontWeight: 600, marginRight: "8px" }}>
                    +62
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="8123456789"
                    value={form.noHp}
                    onChange={(e) => {
                      let digits = e.target.value.replace(/\D/g, "");
                      if (digits.startsWith("0")) digits = digits.slice(1);
                      digits = digits.slice(0, 11);
                      handleChange("noHp", digits);
                    }}
                    style={{
                      border: "none",
                      outline: "none",
                      background: "transparent",
                      flex: 1,
                      width: "100%",
                      padding: 0,
                      fontSize: "15px",
                    }}
                  />
                </div>
                {errors.noHp && <span className="field-error">{errors.noHp}</span>}
              </div>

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

              {coords && (
                <div className="form-group">
                  <div style={{ height: "250px", width: "100%", borderRadius: "8px", overflow: "hidden", border: "1px solid #cfcfcf" }}>
                    <LocationMap
                      lat={coords.lat}
                      lng={coords.lng}
                      label={form.nama || "Lokasi Anda"}
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13, color: "#374151", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={pernyataan}
                    onChange={(e) => {
                      setPernyataan(e.target.checked);
                      setErrors({ ...errors, pernyataan: "" });
                    }}
                    style={{ marginTop: 2 }}
                  />
                  <span>
                    Saya menyatakan bahwa informasi yang saya isikan adalah <strong>benar</strong> dan dapat dipertanggungjawabkan.
                  </span>
                </label>
                {errors.pernyataan && <span className="field-error">{errors.pernyataan}</span>}
              </div>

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
              <div className="info-icon icon-teal"><MapPin size={20} /></div>
              <div>
                <h3>Informasi Berbasis Lokasi</h3>
                <p>Informasi kekeringan disajikan berdasarkan lokasi sehingga kondisi di setiap wilayah lebih mudah dipahami.</p>
              </div>
            </div>
            <div className="info-item">
              <div className="info-icon icon-blue"><ClipboardList size={20} /></div>
              <div>
                <h3>Pelaporan Lebih Terstruktur</h3>
                <p>Informasi laporan kekeringan dapat disampaikan dan dikelola melalui satu sistem.</p>
              </div>
            </div>
            <div className="info-item">
              <div className="info-icon icon-orange"><ShieldCheck size={20} /></div>
              <div>
                <h3>Informasi Mitigasi</h3>
                <p>Informasi kegiatan mitigasi kekeringan dapat diakses melalui peta.</p>
              </div>
            </div>
            <div className="info-item">
              <div className="info-icon icon-green"><Users size={20} /></div>
              <div>
                <h3>Mendukung Koordinasi</h3>
                <p>Data laporan, pengajuan, dan hasil survei dapat menjadi informasi pendukung bagi pihak terkait.</p>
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
                <div><strong>Email:</strong> {form.email}</div>
                <div><strong>Nama:</strong> {form.nama}</div>
                <div><strong>NIK:</strong> {form.nik}</div>
                <div><strong>Alamat:</strong> {form.alamat}</div>
                <div><strong>No. HP:</strong> +62 {form.noHp}</div>
                <div><strong>Lokasi:</strong> {form.lokasi || "-"}</div>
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
    </>
  );
}
