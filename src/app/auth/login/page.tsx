'use client'

import {
  Eye,
  EyeOff,
  Mail,
  MapPin,
  ClipboardList,
  ShieldCheck,
  Users,
  Lock,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!email || !password) {
      setError('Email dan password wajib diisi.')
      return
    }

    if (!email.includes('@')) {
      setError('Format email tidak valid.')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const response = await res.json()

      if (!res.ok || !response.success) {
        setError(response.message ?? 'Email atau password salah.')
        setLoading(false)
        return
      }

      setSuccess('Login berhasil. Mengalihkan...')

      // Debug: lihat struktur response di console browser
      console.log('Response Login:', response)

      // Ambil role dari response. API Route Next.js membungkus dengan { success, data }
      // Jadi role bisa ada di response.data.role atau response.data.user.role
      const userData = response.data?.user ?? response.data ?? response.user
      const role = userData?.role ?? 'warga'

      console.log('Role yang terdeteksi:', role)

      const redirectMap: Record<string, string> = {
        superadmin: '/dashboard/superadmin',
        admin: '/dashboard/admin',
        petugas: '/dashboard/petugas',
        warga: '/dashboard/warga',
      }

      const target = redirectMap[role] ?? '/dashboard/warga'

      // Full reload agar cookie langsung dibaca oleh server
      setTimeout(() => {
        window.location.href = target
      }, 500)
    } catch (err) {
      console.error('Login error:', err)
      setError('Terjadi kesalahan jaringan. Coba lagi.')
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* --- KIRI: FORM LOGIN --- */}
      <div className="login-left">
        <div className="login-card">
          <h1>LOGIN</h1>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleLogin}>
            {/* Email */}
            <div className="form-group">
              <label>Email</label>
              <div className="input-with-icon">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  placeholder="Masukkan Email Anda"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label>Password</label>
              <div className="input-with-icon password-input">
                <Lock size={18} className="input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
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

            {/* Tombol Login */}
            <button
              className="login-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'MEMPROSES...' : 'LOGIN'}
            </button>

            {/* Link Bawah */}
            <div className="login-links">
              <p>
                Lupa akun?{' '}
                <Link href="/auth/reset-password" className="link-bold">
                  Reset Password
                </Link>
              </p>
              <p className="text-center">atau</p>
              <p>
                <Link href="/auth/register" className="link-bold">
                  Daftar Sekarang
                </Link>
              </p>
            </div>
          </form>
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
  )
}