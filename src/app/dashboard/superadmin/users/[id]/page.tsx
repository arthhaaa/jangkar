'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Trash2, Mail, User, Phone, MapPin, Home } from 'lucide-react'

interface UserDetail {
  id: number
  nama_panjang: string
  email: string
  nik: string
  alamat: string
  no_hp: string
  id_role: 'adm' | 'ptg' | 'spr' | 'wrg'
  is_active: boolean
  lokasi?: any
}

const ROLE_LABEL: Record<string, string> = {
  adm: 'Admin Sistem',
  ptg: 'Petugas Lapangan',
  spr: 'Superadmin',
  wrg: 'Warga',
}

export default function DetailUserPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const [user, setUser] = useState<UserDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Fetch detail user
  useEffect(() => {
    async function fetchDetail() {
      try {
        const res = await fetch(`/api/users/${id}`)
        if (res.ok) {
          const response = await res.json()
          const data = response.data ?? response
          setUser(data)
        } else {
          setError('Gagal mengambil data user.')
        }
      } catch (err) {
        setError('Terjadi kesalahan jaringan.')
      } finally {
        setLoading(false)
      }
    }
    if (id) fetchDetail()
  }, [id])

  const handleChange = (field: keyof UserDetail, value: string) => {
    if (!user) return
    setUser({ ...user, [field]: value })
  }

  // Update user
  const handleSave = async () => {
    if (!user) return
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_panjang: user.nama_panjang,
          email: user.email,
          nik: user.nik,
          alamat: user.alamat,
          no_hp: user.no_hp,
        }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        setError(data.message ?? 'Gagal menyimpan perubahan.')
        return
      }

      setSuccess('Data berhasil diperbarui!')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError('Terjadi kesalahan jaringan.')
    } finally {
      setSaving(false)
    }
  }

  // Hapus user
  const handleDelete = async () => {
    if (!confirm('Yakin ingin menghapus user ini? Tindakan ini tidak bisa dibatalkan.')) {
      return
    }
    setDeleting(true)
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' })
      const data = await res.json()

      if (!res.ok || !data.success) {
        setError(data.message ?? 'Gagal menghapus user.')
        return
      }

      router.push('/dashboard/superadmin/users')
    } catch (err) {
      setError('Terjadi kesalahan jaringan.')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center' }}>Memuat data...</div>
  }

  if (error && !user) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#c02020' }}>
        {error}
      </div>
    )
  }

  if (!user) {
    return <div style={{ padding: 40, textAlign: 'center' }}>User tidak ditemukan.</div>
  }

  return (
    <div style={{ padding: 24, maxWidth: 700, margin: '0 auto' }}>
      <Link
        href="/dashboard/superadmin/users"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          color: '#666',
          textDecoration: 'none',
          marginBottom: 20,
          fontSize: 14,
        }}
      >
        <ArrowLeft size={16} />
        Kembali ke Manajemen Pengguna
      </Link>

      <div
        style={{
          background: '#fff',
          padding: 32,
          borderRadius: 12,
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
          border: '2px solid #1a1a1a',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 4 }}>
              Detail Pengguna
            </h1>
            <p style={{ color: '#666', fontSize: 14 }}>
              Role: <strong>{ROLE_LABEL[user.id_role] ?? user.id_role}</strong>
            </p>
          </div>

          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: '#fee2e2',
              color: '#991b1b',
              border: '1px solid #fca5a5',
              padding: '8px 16px',
              borderRadius: 6,
              cursor: deleting ? 'not-allowed' : 'pointer',
              fontSize: 14,
              fontWeight: 'bold',
            }}
          >
            <Trash2 size={16} />
            {deleting ? 'Menghapus...' : 'Hapus User'}
          </button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#991b1b', padding: 12, borderRadius: 6, marginBottom: 16, fontSize: 14 }}>
            {error}
          </div>
        )}
        {success && (
          <div style={{ background: '#dcfce7', color: '#166534', padding: 12, borderRadius: 6, marginBottom: 16, fontSize: 14 }}>
            {success}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field label="Nama Lengkap" icon={<User size={16} />}>
            <input
              type="text"
              value={user.nama_panjang ?? ''}
              onChange={(e) => handleChange('nama_panjang', e.target.value)}
              style={inputStyle}
            />
          </Field>

          <Field label="Email" icon={<Mail size={16} />}>
            <input
              type="email"
              value={user.email ?? ''}
              onChange={(e) => handleChange('email', e.target.value)}
              style={inputStyle}
            />
          </Field>

          <Field label="NIK" icon={<User size={16} />}>
            <input
              type="text"
              value={user.nik ?? ''}
              onChange={(e) => handleChange('nik', e.target.value)}
              style={inputStyle}
            />
          </Field>

          <Field label="Alamat" icon={<Home size={16} />}>
            <input
              type="text"
              value={user.alamat ?? ''}
              onChange={(e) => handleChange('alamat', e.target.value)}
              style={inputStyle}
            />
          </Field>

          <Field label="No. HP" icon={<Phone size={16} />}>
            <input
              type="text"
              value={user.no_hp ?? ''}
              onChange={(e) => handleChange('no_hp', e.target.value)}
              style={inputStyle}
            />
          </Field>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            background: '#c02020',
            color: '#fff',
            padding: 14,
            borderRadius: 6,
            border: 'none',
            fontSize: 16,
            fontWeight: 'bold',
            cursor: saving ? 'not-allowed' : 'pointer',
            marginTop: 24,
            width: '100%',
            opacity: saving ? 0.6 : 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <Save size={18} />
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>
    </div>
  )
}

// ===== Komponen Pembantu =====
function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 'bold', marginBottom: 6 }}>
        {icon}
        {label}
      </label>
      {children}
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #ccc',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
}