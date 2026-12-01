"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Mail, MapPin, ClipboardList, ShieldCheck, Users, XCircle } from "lucide-react";
import Navbar from "@/components/Navbar";

type Step = "email" | "sent" | "password" | "success";

function inspectPassword(password: string) {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const normalized = password.toLowerCase();
  const common = /password|qwerty|admin|123456|abcdef/.test(normalized);
  const repeated = /(.)\1{2,}/.test(password);
  const hasSequence = Array.from({ length: Math.max(0, password.length - 2) }, (_, index) => {
    const first = password.charCodeAt(index);
    const second = password.charCodeAt(index + 1);
    const third = password.charCodeAt(index + 2);
    return (second === first + 1 && third === second + 1) || (second === first - 1 && third === second - 1);
  }).some(Boolean);

  const criteriaCount = Object.values(checks).filter(Boolean).length;
  const lengthBonus = password.length >= 16 ? 2 : password.length >= 12 ? 1 : 0;
  const patternPenalty = common ? 2 : repeated || hasSequence ? 1 : 0;
  const score = password ? Math.max(0, Math.min(7, criteriaCount + lengthBonus - patternPenalty)) : 0;
  const level = score >= 7
    ? { label: "Sangat kuat", color: "#059669" }
    : score >= 5
      ? { label: "Kuat", color: "#10b981" }
      : score >= 3
        ? { label: "Cukup", color: "#d97706" }
        : { label: "Lemah", color: "#dc2626" };

  return { checks, score, ...level, hasCommonPattern: common };
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const passwordInfo = useMemo(() => inspectPassword(password), [password]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resetToken = params.get("token") || "";
    const resetEmail = params.get("email") || "";
    if (resetToken && resetEmail) {
      setToken(resetToken);
      setEmail(resetEmail);
      setStep("password");
    }
  }, []);

  const handleRequestLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    if (!email.trim()) return setFormError("Email wajib diisi.");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Tautan reset belum dapat dikirim. Coba lagi.");
      setStep("sent");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Terjadi gangguan jaringan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    if (!token || !email) return setFormError("Tautan reset tidak lengkap. Minta tautan baru melalui email.");
    if (Object.values(passwordInfo.checks).some((passed) => !passed)) {
      return setFormError("Penuhi semua kriteria password sebelum melanjutkan.");
    }
    if (passwordInfo.hasCommonPattern) return setFormError("Hindari kata atau pola yang mudah ditebak seperti password, qwerty, atau 123456.");
    if (password !== confirmPassword) return setFormError("Password dan konfirmasi password belum sama.");

    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, password, password_confirmation: confirmPassword }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Tautan tidak valid atau sudah kedaluwarsa. Minta tautan reset baru.");
      setStep("success");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Password gagal diperbarui. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const criteria = [
    ["length", "Minimal 8 karakter"],
    ["upper", "Huruf besar (A–Z)"],
    ["lower", "Huruf kecil (a–z)"],
    ["number", "Angka (0–9)"],
    ["symbol", "Simbol (misalnya !@#$%)"],
  ] as const;

  return (
    <>
      <Navbar />
      <div className="login-page" style={{ paddingTop: 80 }}>
        <div className="login-left">
          <div className="login-card">
            <h1>RESET PASSWORD</h1>

            {step === "email" && <form onSubmit={handleRequestLink}>
              <p style={{ margin: "0 0 20px", color: "#64748b", fontSize: 14, lineHeight: 1.6 }}>Masukkan email akun. Jika terdaftar, kami akan mengirim tautan untuk membuat password baru.</p>
              <div className="form-group">
                <label htmlFor="reset-email">Email</label>
                <div className="input-with-icon">
                  <Mail size={18} className="input-icon" />
                  <input id="reset-email" type="email" autoComplete="email" required placeholder="Masukkan email Anda" value={email} onChange={(event) => setEmail(event.target.value)} />
                </div>
              </div>
              {formError && <p role="alert" style={errorStyle}>{formError}</p>}
              <button className="login-submit" type="submit" disabled={loading}>{loading ? "MENGIRIM…" : "KIRIM TAUTAN RESET"}</button>
              <div className="login-links"><p>Ingat password? <Link href="/auth/login" className="link-bold">Login</Link></p></div>
            </form>}

            {step === "sent" && <div style={{ textAlign: "center", padding: "12px 0" }}>
              <div style={successIconStyle}><Mail size={25} /></div>
              <h2 style={{ margin: "0 0 10px", color: "#172033", fontSize: 20 }}>Periksa email Anda</h2>
              <p style={{ margin: "0 0 20px", color: "#64748b", fontSize: 14, lineHeight: 1.7 }}>Jika <strong>{email}</strong> terdaftar, tautan untuk membuat password baru akan segera dikirim. Periksa folder spam juga.</p>
              <button type="button" className="login-submit" onClick={() => setStep("email")}>KIRIM ULANG TAUTAN</button>
              <div className="login-links"><p><Link href="/auth/login" className="link-bold">Kembali ke Login</Link></p></div>
            </div>}

            {step === "password" && <form onSubmit={handleResetPassword}>
              <p style={{ margin: "0 0 18px", color: "#64748b", fontSize: 14, lineHeight: 1.6 }}>Buat password baru untuk <strong>{email}</strong>.</p>
              <div className="form-group">
                <label htmlFor="new-password">Password baru</label>
                <div className="input-with-icon password-input">
                  <input id="new-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Buat password baru" value={password} onChange={(event) => setPassword(event.target.value)} />
                  <button type="button" className="toggle-password" aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} onClick={() => setShowPassword((shown) => !shown)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                </div>
                {password && <div style={{ marginTop: 11 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 6, fontSize: 12 }}><span style={{ color: "#64748b" }}>Perkiraan kekuatan password</span><strong style={{ color: passwordInfo.color }}>{passwordInfo.label}</strong></div>
                  <div role="progressbar" aria-label="Kekuatan password" aria-valuemin={0} aria-valuemax={7} aria-valuenow={passwordInfo.score} style={{ height: 6, overflow: "hidden", borderRadius: 99, background: "#e2e8f0" }}><div style={{ height: "100%", width: `${(passwordInfo.score / 7) * 100}%`, background: passwordInfo.color, transition: "width .2s ease, background .2s ease" }} /></div>
                  <p style={{ margin: "6px 0 8px", color: "#64748b", fontSize: 11 }}>Panjang 12 karakter atau lebih biasanya lebih kuat. Hindari urutan dan karakter berulang.</p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "6px 10px" }}>
                    {criteria.map(([key, label]) => <div key={key} style={{ display: "flex", alignItems: "center", gap: 5, color: passwordInfo.checks[key] ? "#059669" : "#94a3b8", fontSize: 11 }}>
                      {passwordInfo.checks[key] ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{label}
                    </div>)}
                  </div>
                </div>}
              </div>
              <div className="form-group">
                <label htmlFor="confirm-password">Konfirmasi password</label>
                <div className="input-with-icon password-input">
                  <input id="confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Ulangi password baru" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
                  <button type="button" className="toggle-password" aria-label={showConfirmPassword ? "Sembunyikan konfirmasi password" : "Tampilkan konfirmasi password"} onClick={() => setShowConfirmPassword((shown) => !shown)}>{showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                </div>
                {confirmPassword && <p style={{ margin: "6px 0 0", color: password === confirmPassword ? "#059669" : "#dc2626", fontSize: 11 }}>{password === confirmPassword ? "Password cocok" : "Password belum sama"}</p>}
              </div>
              {formError && <p role="alert" style={errorStyle}>{formError}</p>}
              <button className="login-submit" type="submit" disabled={loading}>{loading ? "MENYIMPAN…" : "SIMPAN PASSWORD BARU"}</button>
              <div className="login-links"><p><Link href="/auth/login" className="link-bold">Kembali ke Login</Link></p></div>
            </form>}

            {step === "success" && <div style={{ textAlign: "center", padding: "16px 0" }}>
              <div style={{ ...successIconStyle, background: "#dcfce7", color: "#15803d" }}><CheckCircle2 size={28} /></div>
              <h2 style={{ margin: "0 0 10px", color: "#166534", fontSize: 20 }}>Password berhasil diperbarui</h2>
              <p style={{ margin: "0 0 20px", color: "#64748b", fontSize: 14, lineHeight: 1.6 }}>Silakan login menggunakan password baru Anda.</p>
              <button className="login-submit" type="button" onClick={() => router.push("/auth/login")}>LANJUT KE LOGIN</button>
            </div>}
          </div>
        </div>

        <div className="login-right">
          <div className="info-card">
            <div className="info-item"><div className="info-icon icon-teal"><MapPin size={20} /></div><div><h3>Informasi Berbasis Lokasi</h3><p>Informasi kekeringan disajikan berdasarkan lokasi sehingga kondisi di setiap wilayah lebih mudah dipahami.</p></div></div>
            <div className="info-item"><div className="info-icon icon-blue"><ClipboardList size={20} /></div><div><h3>Pelaporan Lebih Terstruktur</h3><p>Informasi laporan kekeringan dapat disampaikan dan dikelola melalui satu sistem.</p></div></div>
            <div className="info-item"><div className="info-icon icon-orange"><ShieldCheck size={20} /></div><div><h3>Informasi Mitigasi</h3><p>Informasi kegiatan mitigasi kekeringan dapat diakses melalui peta.</p></div></div>
            <div className="info-item"><div className="info-icon icon-green"><Users size={20} /></div><div><h3>Mendukung Koordinasi</h3><p>Data laporan, pengajuan, dan hasil survei dapat menjadi informasi pendukung bagi pihak terkait.</p></div></div>
          </div>
        </div>
      </div>
    </>
  );
}

const errorStyle = { margin: "0 0 12px", color: "#b91c1c", fontSize: 12, lineHeight: 1.5 };
const successIconStyle = { display: "grid", placeItems: "center", width: 52, height: 52, margin: "0 auto 14px", borderRadius: 16, background: "#e0f2fe", color: "#0369a1" };
