'use client'

import { useState } from 'react'
import { User } from 'lucide-react'
import type { UserProfile } from '@/types/user'

interface Props {
  user: UserProfile
  onSave: (data: Partial<UserProfile>) => Promise<void>
}

export default function ProfileForm({ user, onSave }: Props) {
  const [form, setForm] = useState({
    email: user.email,
    nama: user.nama,
    password: '',
    nik: user.nik,
    alamat: user.alamat,
    noHp: user.noHp,
  })
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      await onSave(form)
      alert('Profile berhasil diubah!')
    } catch {
      alert('Gagal mengubah profile')
    } finally {
      setLoading(false)
    }
  }

  const fields = [
    { name: 'email',    placeholder: 'Email',        type: 'email',    disabled: true  },
    { name: 'nama',     placeholder: 'Nama Lengkap', type: 'text',     disabled: false },
    { name: 'password', placeholder: '********',     type: 'password', disabled: false },
    { name: 'nik',      placeholder: 'NIK',          type: 'text',     disabled: true  },
    { name: 'alamat',   placeholder: 'Alamat',       type: 'text',     disabled: false },
    { name: 'noHp',     placeholder: 'No. HP',       type: 'text',     disabled: false },
  ]

  return (
    <div className="profile-card">
      {/* Avatar pakai icon lucide */}
      <div className="avatar">
        <User size={64} strokeWidth={1.8} color="#3b2a5a" />
      </div>

      {fields.map((f) => (
        <input
          key={f.name}
          name={f.name}
          type={f.type}
          value={form[f.name as keyof typeof form]}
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