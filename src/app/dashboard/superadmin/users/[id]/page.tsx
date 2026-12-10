'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Trash2, Mail, User, Phone, Home } from 'lucide-react'
import ModalPopup from '@/components/ModalPopup'

interface UserDetail {
  id: string
  nama_panjang: string
  email: string
  nik: string
  alamat: string
  no_hp: string
  id_role: 'adm' | 'ptg' | 'spr' | 'wrg'
  is_active: boolean
  lokasi?: unknown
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

  // State untuk Modal Popup
  const [popupOpen, setPopupOpen] = useState(false)
  const [popupType, setPopupType] = useState<'success' | 'error' | 'confirm'>('success')
  const [popupTitle, setPopupTitle] = useState('')
  const [confirmAction, setConfirmAction] = useState<() => void>(() => {})

  const showPopup = (type: 'success' | 'error' | 'confirm', msg: string) => {
    setPopupType(type)
    setPopupTitle(msg)
    setPopupOpen(true)
  }

  useEffect(() => {
    async function fetchDetail() {
      try {
        const res = await fetch(`/api/users/${encodeURIComponent(id)}`, { cache: 'no-store' })
        const response = await res.json()
        let rawUser: Record<string, unknown> | null = null

        if (res.ok) {
          let detail: Record<string, unknown> = response
          for (let depth = 0; depth < 5; depth += 1) {
            const nested = detail.user ?? detail.data
            if (!nested || typeof nested !== 'object') break
            detail = nested as Record<string, unknown>
          }
          if (detail.id || detail.id_role || detail.role) rawUser = detail
        }

        // Sebagian API tidak menerima ID publik dari tautan detail. Ambil akun
        // dari daftar sebagai fallback agar halaman tetap bisa dibuka.
        if (!rawUser) {
          const listResponse = await fetch('/api/users', { cache: 'no-store' })
          const listData = await listResponse.json()
          if (!listResponse.ok) throw new Error(listData?.message || response?.message || 'Gagal mengambil data user.')
          const users: Array<Record<string, unknown>> = Array.isArray(listData?.data)
            ? listData.data
            : Array.isArray(listData?.data?.data)
              ? listData.data.data
              : []
          rawUser = users.find((item) => String(item.id) === String(id)) ?? null
        }

        if (!rawUser) {
          showPopup('error', response?.message || 'User tidak ditemukan di database.')
          return
        }

        const rawRole = String(rawUser.id_role ?? rawUser.role ?? '').toLowerCase()
        const role = rawRole === 'admin' ? 'adm' : rawRole === 'petugas' || rawRole === 'petugas_lapangan' ? 'ptg' : rawRole
        if (!['adm', 'ptg'].includes(role)) {
          showPopup('error', 'Superadmin hanya dapat mengelola akun admin dan petugas.')
          return
        }

        setUser({
          id: String(rawUser.id ?? id),
          nama_panjang: String(rawUser.nama_panjang ?? rawUser.name ?? ''),
          email: String(rawUser.email ?? ''),
          nik: String(rawUser.nik ?? ''),
          id_role: role as UserDetail['id_role'],
          is_active: Boolean(rawUser.is_active),
          alamat: String(rawUser.alamat ?? rawUser.alamat_lengkap ?? rawUser.address ?? ''),
          no_hp: String(rawUser.no_hp ?? rawUser.nomor_hp ?? rawUser.nomor_telepon ?? rawUser.telepon ?? rawUser.phone_number ?? rawUser.phone ?? ''),
        })
      } catch (err) {
        showPopup('error', err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.')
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

  const handleSave = async () => {
    if (!user) return
    setSaving(true)

    try {
      const res = await fetch(`/api/users/${encodeURIComponent(id)}`, {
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
        showPopup('error', data.message ?? 'Gagal menyimpan perubahan.')
        return
      }

      showPopup('success', 'Data berhasil diperbarui!')
    } catch {
      showPopup('error', 'Terjadi kesalahan jaringan.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteClick = () => {
    setPopupType('confirm')
    setPopupTitle('Apakah yakin ingin menghapus pengguna ?')
    setConfirmAction(() => handleDeleteConfirm)
    setPopupOpen(true)
  }

  const handleDeleteConfirm = async () => {
    setPopupOpen(false)
    setDeleting(true)
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' })
      const data = await res.json()

      if (!res.ok || !data.success) {
        showPopup('error', data.message ?? 'Gagal menghapus user.')
        return
      }

      showPopup('success', 'Akun berhasil dihapus')
      
      setTimeout(() => {
        router.push('/dashboard/superadmin/users')
      }, 2000)
      
    } catch {
      showPopup('error', 'Terjadi kesalahan jaringan.')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center' }}>Memuat data...</div>
  }

  if (!user) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <p>User tidak ditemukan.</p>
        <Link href="/dashboard/superadmin/users" style={{ color: '#2563eb', textDecoration: 'underline' }}>
          Kembali ke Daftar Pengguna
        </Link>
      </div>
    )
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
            onClick={handleDeleteClick}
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Field label="Nama Lengkap" icon={<User size={16} />}>
            <input type="text" value={user.nama_panjang ?? ''} onChange={(e) => handleChange('nama_panjang', e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Email" icon={<Mail size={16} />}>
            <input type="email" value={user.email ?? ''} onChange={(e) => handleChange('email', e.target.value)} style={inputStyle} />
          </Field>
          <Field label="NIK" icon={<User size={16} />}>
            <input type="text" value={user.nik ?? ''} onChange={(e) => handleChange('nik', e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Alamat" icon={<Home size={16} />}>
            <input type="text" value={user.alamat ?? ''} onChange={(e) => handleChange('alamat', e.target.value)} style={inputStyle} />
          </Field>
          <Field label="No. HP" icon={<Phone size={16} />}>
            <input type="text" value={user.no_hp ?? ''} onChange={(e) => handleChange('no_hp', e.target.value)} style={inputStyle} />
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

      <ModalPopup
        isOpen={popupOpen}
        onClose={() => setPopupOpen(false)}
        title={popupTitle}
        type={popupType}
        onConfirm={confirmAction}
        confirmText="Iya"
        cancelText="Tidak"
      />
    </div>
  )
}

// ===== Komponen Pembantu (Field & Style) =====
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
