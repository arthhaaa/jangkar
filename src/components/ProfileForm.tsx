'use client'

import { useState } from 'react'
import { User, Phone } from 'lucide-react' // Tambahkan import Phone
import type { ProfileUpdatePayload, UserProfile } from '@/types/user'
import ModalPopup from '@/components/ModalPopup'
import { toApiErrorInfo } from '@/lib/api-error-info';


interface Props {
  user: UserProfile
  onSave: (data: ProfileUpdatePayload) => Promise<void>
}

interface FormState {
  email: string
  nama_panjang: string
  password_lama: string 
  password_baru: string 
  nik: string
  alamat: string
  no_hp: string
}

export default function ProfileForm({ user, onSave }: Props) {
  // 1. Fungsi untuk membersihkan awalan 0 atau +62 dari nomor HP
  const cleanPhoneNumber = (phone?: string | null) => {
    if (!phone) return ""
    // Hapus '0' di awal, atau '+62', atau '62'
    return phone.replace(/^0/, "").replace(/^\+?62/, "")
  }

  const [form, setForm] = useState<FormState>({
    email: user.email ?? '',
    nama_panjang: user.nama_panjang ?? '',
    password_lama: '',
    password_baru: '',
    nik: user.nik ?? '',
    alamat: user.alamat ?? '',
    no_hp: cleanPhoneNumber(user.no_hp), // <-- Terapkan pembersihan di sini
  })
  
  const [loading, setLoading] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifType, setNotifType] = useState<'success' | 'error'>('success')
  const [notifMsg, setNotifMsg] = useState('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      if (form.password_baru && !form.password_lama) {
        setNotifMsg('Password lama wajib diisi jika ingin mengubah password.')
        setNotifType('error')
        setNotifOpen(true)
        setLoading(false)
        return
      }

      const payload: ProfileUpdatePayload = {
        nama_panjang: form.nama_panjang,
        alamat: form.alamat,
        // 2. Gabungkan kembali +62 saat data dikirim ke database
        no_hp: form.no_hp ? `+62${form.no_hp}` : "", 
      }

      if (form.password_baru) {
        payload.password_lama = form.password_lama
        payload.password = form.password_baru
      }

      await onSave(payload)
      
      setNotifMsg('Profile berhasil diubah!')
      setNotifType('success')
      setNotifOpen(true)
      
      setForm(prev => ({ ...prev, password_lama: '', password_baru: '' }))

    } catch (err) {
    const apiError = toApiErrorInfo(err);
      setNotifMsg(apiError.message ?? 'Gagal mengubah profile')
      setNotifType('error')
      setNotifOpen(true)
    } finally {
      setLoading(false)
    }
  }

  // Daftar field dipisah, karena no_hp punya desain khusus
  const fields: Array<{
    name: keyof FormState
    placeholder: string
    type: string
    disabled: boolean
  }> = [
    { name: 'email',        placeholder: 'Email',        type: 'email',    disabled: true  },
    { name: 'nama_panjang', placeholder: 'Nama Lengkap', type: 'text',     disabled: false },
    { name: 'password_lama',placeholder: 'Password Lama (isi jika ganti)', type: 'password', disabled: false },
    { name: 'password_baru',placeholder: 'Password Baru', type: 'password', disabled: false },
    { name: 'nik',          placeholder: 'NIK',          type: 'text',     disabled: true  },
    { name: 'alamat',       placeholder: 'Alamat',       type: 'text',     disabled: false },
  ]

  return (
    <div className="profile-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="avatar">
        <User size={64} strokeWidth={1.8} color="#3b2a5a" />
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Render field selain no_hp */}
        {fields.map((f) => (
          <input
            key={f.name}
            name={f.name}
            type={f.type}
            value={form[f.name]}
            onChange={handleChange}
            placeholder={f.placeholder}
            disabled={f.disabled}
            className="profile-input"
          />
        ))}

        {/* 3. Desain Khusus untuk No HP dengan +62 */}
        <div style={{ display: "flex", alignItems: "center", backgroundColor: "#eef1f5", border: "1px solid #999", borderRadius: "8px", overflow: "hidden" }}>
          <div style={{ padding: "14px 16px", backgroundColor: "#e2e8f0", borderRight: "1px solid #999", display: "flex", alignItems: "center", gap: "6px", color: "#333", fontWeight: "bold" }}>
            <Phone size={16} /> +62
          </div>
          <input
            type="text"
            name="no_hp"
            placeholder="81234567890"
            value={form.no_hp}
            onChange={(e) => setForm({ ...form, no_hp: e.target.value.replace(/\D/g, "") })} // Hanya angka
            style={{ flex: 1, padding: "14px 16px", border: "none", outline: "none", background: "transparent", fontSize: "14px" }}
          />
        </div>
      </div>

      <button onClick={handleSubmit} disabled={loading} className="btn-ubah" style={{ marginTop: '20px' }}>
        {loading ? 'Menyimpan...' : 'UBAH PROFILE'}
      </button>

      <ModalPopup
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={notifMsg}
        type={notifType}
      />
    </div>
  )
}
