"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Eye,
  EyeOff,
  MapPin,
  ClipboardList,
  ShieldCheck,
  Users,
} from "lucide-react";

export default function ResetPasswordPage() {
  const router = useRouter();

  // Step: "email" | "password" | "success"
  const [step, setStep] = useState<"email" | "password" | "success">("email");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // === STEP 1: Cek Email ===
  const handleCheckEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email) {
      setError("Email wajib diisi.");
      return;
    }
    if (!email.includes("@")) {
      setError("Format email tidak valid.");
      return;
    }

    const users = JSON.parse(localStorage.getItem("jgis_users") || "[]");
    const user = users.find((item: any) => item.email === email);

    if (!user) {
      setError("Email belum terdaftar.");
      return;
    }

    // Email terdaftar → lanjut ke step password
    setSuccess("Email terdaftar. Silakan isi password baru.");
    setStep("password");
  };

  // === STEP 2: Simpan Password Baru ===
  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!password || !confirmPassword) {
      setError("Password dan konfirmasi wajib diisi.");
      return;
    }
    if (password.length < 6) {
      setError("Password minimal 6 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Password dan konfirmasi password harus sama.");
      return;
    }

    // Update password di localStorage
    const users = JSON.parse(localStorage.getItem("jgis_users") || "[]");
    const updatedUsers = users.map((item: any) =>
      item.email === email ? { ...item, password } : item
    );
    localStorage.setItem("jgis_users", JSON.stringify(updatedUsers));

    setSuccess("Password berhasil direset. Silakan login ulang.");
    setStep("success");

    // Redirect ke login setelah 2 detik
    setTimeout(() => {
      router.push("/auth/login");
    }, 2000);
  };

  return (
    <div className="login-page">

      {/* --- KIRI: FORM --- */}
      <div className="login-left">
        <div className="login-card">
          <h1>RESET PASSWORD</h1>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {/* === STEP 1: EMAIL === */}
          {step === "email" && (
            <form onSubmit={handleCheckEmail}>
              <div className="form-group">
                <label>Email</label>
                <div className="input-with-icon">
                  <Mail size={18} className="input-icon" />
                  <input
                    type="email"
                    placeholder="Masukkan Email Anda"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <button className="login-submit" type="submit">
                KIRIM
              </button>

              <div className="login-links">
                <p>
                  Ingat password?{" "}
                  <Link href="/auth/login" className="link-bold">
                    Login
                  </Link>
                </p>
              </div>
            </form>
          )}

          {/* === STEP 2: PASSWORD BARU === */}
          {step === "password" && (
            <form onSubmit={handleResetPassword}>
              <div className="form-group">
                <label>Password</label>
                <div className="input-with-icon password-input">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Konfirmasi Password</label>
                <div className="input-with-icon password-input">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Konfirmasi Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              <button
                className="login-submit"
                type="submit"
                disabled={password !== confirmPassword && confirmPassword !== ""}
              >
                RESET PASSWORD
              </button>

              <div className="login-links">
                <p>
                  <Link href="/auth/login" className="link-bold">
                    Kembali ke Login
                  </Link>
                </p>
              </div>
            </form>
          )}

          {/* === STEP 3: SUKSES === */}
          {step === "success" && (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <p style={{ marginBottom: 20, color: "#166534", fontWeight: 600 }}>
                ✓ Password berhasil direset!
              </p>
              <p style={{ color: "#6b7280", fontSize: 13 }}>
                Anda akan diarahkan ke halaman login...
              </p>
            </div>
          )}
        </div>
      </div>

      {/* --- KANAN: PANEL INFO --- */}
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

    </div>
  );
}