'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Trash2, Mail, User, Phone, MapPin, Home } from 'lucide-react'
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

  // State untuk Modal Popup
  const [popupOpen, setPopupOpen] = useState(false)
  const [popupType, setPopupType] = useState<'success' | 'error' | 'confirm'>('success')
  const [popupTitle, setPopupTitle] = useState('')
  const [confirmAction, setConfirmAction] = useState<() => void>(() => {})

  useEffect(() => {
    async function fetchDetail() {
      try {
        // === OPSI B: AMBIL DARI ENDPOINT LIST, LALU FILTER BERDASARKAN ID ===
        const res = await fetch(`/api/users`) 
        
        if (res.ok) {
          const response = await res.json()
          
          // Pastikan data yang diterima berbentuk array
          const userList = Array.isArray(response.data)
            ? response.data
            : Array.isArray(response)
            ? response
            : []

          // Cari user yang ID-nya cocok dengan URL
          const foundUser = userList.find((u: any) => String(u.id) === String(id))
          
          if (foundUser) {
            if (foundUser.id_role === 'adm' || foundUser.id_role === 'ptg') {
              setUser(foundUser)
            } else {
              showPopup('error', 'Superadmin hanya dapat mengelola akun admin dan petugas.')
            }
          } else {
            showPopup('error', 'User tidak ditemukan di database.')
          }
        } else {
          showPopup('error', 'Gagal mengambil data user.')
        }
      } catch (err) {
        showPopup('error', 'Terjadi kesalahan jaringan.')
      } finally {
        setLoading(false)
      }
    }
    if (id) fetchDetail()
  }, [id])

  const showPopup = (type: 'success' | 'error', msg: string) => {
    setPopupType(type)
    setPopupTitle(msg)
    setPopupOpen(true)
  }

  const handleChange = (field: keyof UserDetail, value: string) => {
    if (!user) return
    setUser({ ...user, [field]: value })
  }

  const handleSave = async () => {
    if (!user) return
    setSaving(true)
    setError('')

    try {
      // Catatan: Simpan (PUT) dan Hapus (DELETE) mungkin akan error 404 
      // jika backend Laravel benar-benar menolak ID berupa String.
      // Namun kita tetap pasang tombolnya agar tampilan form siap.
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
        showPopup('error', data.message ?? 'Gagal menyimpan perubahan.')
        return
      }

      showPopup('success', 'Data berhasil diperbarui!')
    } catch (err) {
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
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' })
      const data = await res.json()

      if (!res.ok || !data.success) {
        showPopup('error', data.message ?? 'Gagal menghapus user.')
        return
      }

      showPopup('success', 'Akun berhasil dihapus')
      
      setTimeout(() => {
        router.push('/dashboard/superadmin/users')
      }, 2000)
      
    } catch (err) {
      showPopup('error', 'Terjadi kesalahan jaringan.')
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
