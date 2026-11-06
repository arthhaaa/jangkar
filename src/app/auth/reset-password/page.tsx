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
import Navbar from "@/components/Navbar";
import ModalPopup from "@/components/ModalPopup"; // <-- 1. IMPORT MODAL

export default function ResetPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<"email" | "password" | "success">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // 2. TAMBAHKAN STATE UNTUK POPUP ERROR
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifMsg, setNotifMsg] = useState("");

  const handleCheckEmail = (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      setNotifMsg("Email wajib diisi.");
      setNotifOpen(true);
      return;
    }
    if (!email.includes("@")) {
      setNotifMsg("Format email tidak valid.");
      setNotifOpen(true);
      return;
    }

    const users = JSON.parse(localStorage.getItem("jgis_users") || "[]");
    const user = users.find((item: any) => item.email === email);

    if (!user) {
      setNotifMsg("Email belum terdaftar.");
      setNotifOpen(true);
      return;
    }

    setStep("password");
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (!password || !confirmPassword) {
      setNotifMsg("Password dan konfirmasi wajib diisi.");
      setNotifOpen(true);
      return;
    }
    if (password.length < 6) {
      setNotifMsg("Password minimal 6 karakter.");
      setNotifOpen(true);
      return;
    }
    if (password !== confirmPassword) {
      setNotifMsg("Password dan konfirmasi password harus sama.");
      setNotifOpen(true);
      return;
    }

    const users = JSON.parse(localStorage.getItem("jgis_users") || "[]");
    const updatedUsers = users.map((item: any) =>
      item.email === email ? { ...item, password } : item
    );
    localStorage.setItem("jgis_users", JSON.stringify(updatedUsers));

    // Karena step "success" sudah didesain bagus, kita langsung pindah step saja
    setStep("success");

    setTimeout(() => {
      router.push("/auth/login");
    }, 2000);
  };

  return (
    <>
      {/* NAVBAR */}
      <Navbar />

      <div className="login-page" style={{ paddingTop: 80 }}>
        {/* --- KIRI: FORM --- */}
        <div className="login-left">
          <div className="login-card">
            <h1>RESET PASSWORD</h1>

            {/* Hapus alert error/success biasa karena sudah pakai popup */}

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
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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
      </div>

      {/* 3. TAMBAHKAN MODAL POPUP DI PALING BAWAH */}
      <ModalPopup
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={notifMsg}
        type="error"
      />
    </>
  );
}