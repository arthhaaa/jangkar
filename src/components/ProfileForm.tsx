'use client'

import { useState } from 'react'
import { User } from 'lucide-react'
import type { UserProfile } from '@/types/user'

interface Props {
  user: UserProfile
  onSave: (data: Partial<UserProfile>) => Promise<void>
}

interface FormState {
  email: string
  nama_panjang: string
  password: string
  nik: string
  alamat: string
  no_hp: string
}

export default function ProfileForm({ user, onSave }: Props) {
  const [form, setForm] = useState<FormState>({
    email: user.email ?? '',
    nama_panjang: user.nama_panjang ?? '',
    password: '',
    nik: user.nik ?? '',
    alamat: user.alamat ?? '',
    no_hp: user.no_hp ?? '',
  })
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      // Kirim hanya field yang berubah
      const payload: Partial<UserProfile> = {
        nama_panjang: form.nama_panjang,
        alamat: form.alamat,
        no_hp: form.no_hp,
      }

      // Password opsional
      if (form.password && form.password.length > 0) {
        // @ts-ignore — password akan di-handle di backend
        payload.password = form.password
      }

      await onSave(payload)
      alert('Profile berhasil diubah!')
    } catch (err: any) {
      alert(err.message ?? 'Gagal mengubah profile')
    } finally {
      setLoading(false)
    }
  }

  const fields: Array<{
    name: keyof FormState
    placeholder: string
    type: string
    disabled: boolean
  }> = [
    { name: 'email',        placeholder: 'Email',        type: 'email',    disabled: true  },
    { name: 'nama_panjang', placeholder: 'Nama Lengkap', type: 'text',     disabled: false },
    { name: 'password',     placeholder: '********',     type: 'password', disabled: false },
    { name: 'nik',          placeholder: 'NIK',          type: 'text',     disabled: true  },
    { name: 'alamat',       placeholder: 'Alamat',       type: 'text',     disabled: false },
    { name: 'no_hp',        placeholder: 'No. HP',       type: 'text',     disabled: false },
  ]

  return (
    <div className="profile-card">
      <div className="avatar">
        <User size={64} strokeWidth={1.8} color="#3b2a5a" />
      </div>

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

      <button onClick={handleSubmit} disabled={loading} className="btn-ubah">
        {loading ? 'Menyimpan...' : 'UBAH PROFILE'}
      </button>
    </div>
  )
}