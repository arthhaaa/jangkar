'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, Plus, RefreshCw } from 'lucide-react'

interface User {
  id: number
  nama_panjang: string
  email: string
  id_role: 'adm' | 'ptg' | 'spr' | 'wrg'
  role?: 'admin' | 'petugas' | 'superadmin' | 'warga'
  is_active: boolean
}

const ROLE_LABEL: Record<string, string> = {
  adm: 'Admin',
  ptg: 'Petugas Lapangan',
  spr: 'Superadmin',
  wrg: 'Warga',
}

export default function ManajemenPenggunaPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState<string>('semua')

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/users', { cache: 'no-store' })
      if (res.ok) {
        const response = await res.json()

        // Debug: lihat struktur response di Console Browser
        console.log('RESPONSE /api/users:', response)

        // Superadmin hanya mengelola akun admin dan petugas lapangan.
        const userList = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response)
          ? response
          : []

        setUsers(userList.filter((user: User) => user.id_role === 'adm' || user.id_role === 'ptg'))
      } else {
        setUsers([])
      }
    } catch (error) {
      console.error('Gagal mengambil data user:', error)
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  // Batasi daftar dan CRUD hanya ke admin serta petugas lapangan.
  const safeUsers = Array.isArray(users) ? users : []

  const filteredUsers = safeUsers.filter((user) => {
    const matchSearch =
      user.nama_panjang?.toLowerCase().includes(search.toLowerCase()) ||
      user.email?.toLowerCase().includes(search.toLowerCase())

    const matchRole =
      filterRole === 'semua' ||
      user.role === filterRole ||
      user.id_role === (filterRole === 'admin' ? 'adm' : 'ptg')

    return matchSearch && matchRole
  })

  return (
    <div style={{ padding: 24 }}>
      {/* Tombol Tambah Pengguna */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
        <Link
          href="/dashboard/superadmin/auth/register"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#fbbf24',
            color: '#000',
            padding: '12px 24px',
            borderRadius: 24,
            textDecoration: 'none',
            fontWeight: 'bold',
            fontSize: 14,
            boxShadow: '0 2px 8px rgba(251, 191, 36, 0.4)',
          }}
        >
          <Plus size={18} />
          Tambah Pengguna
        </Link>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          background: '#fff',
          border: '2px solid #1a1a1a',
          borderRadius: 8,
          padding: 12,
          display: 'flex',
          gap: 12,
          marginBottom: 16,
          alignItems: 'center',
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            border: '1px solid #ccc',
            borderRadius: 6,
            padding: '8px 12px',
          }}
        >
          <Search size={16} color="#666" />
          <input
            type="text"
            placeholder="Cari nama, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: 'none', outline: 'none', width: '100%', fontSize: 14 }}
          />
        </div>

        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #ccc',
            fontSize: 14,
            minWidth: 160,
          }}
        >
          <option value="semua">Semua Role</option>
          <option value="admin">Admin</option>
          <option value="petugas">Petugas Lapangan</option>
        </select>

        <button
          onClick={fetchUsers}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 16px',
            borderRadius: 6,
            border: '1px solid #ccc',
            background: '#fff',
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Tabel User */}
      <div
        style={{
          background: '#fff',
          border: '2px solid #1a1a1a',
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#a8a8a8' }}>
              <th style={thStyle}>No</th>
              <th style={thStyle}>Nama</th>
              <th style={thStyle}>Email</th>
              <th style={thStyle}>Role</th>
              <th style={thStyle}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ ...tdStyle, textAlign: 'center', padding: 40 }}>
                  Memuat data...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ ...tdStyle, textAlign: 'center', padding: 40, color: '#999' }}>
                  Tidak ada data pengguna.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user, index) => {
                const roleKey = user.id_role ?? (user.role === 'admin' ? 'adm' : 'ptg')
                return (
                  <tr key={user.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={tdStyle}>{index + 1}</td>
                    <td style={tdStyle}>{user.nama_panjang}</td>
                    <td style={tdStyle}>{user.email}</td>
                    <td style={tdStyle}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: 12,
                          fontSize: 12,
                          fontWeight: 'bold',
                          background: roleKey === 'adm' ? '#dbeafe' : '#dcfce7',
                          color: roleKey === 'adm' ? '#1e40af' : '#166534',
                        }}
                      >
                        {ROLE_LABEL[roleKey] ?? roleKey}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <Link
                        href={`/dashboard/superadmin/users/${user.id}`}
                        style={{ color: '#2563eb', textDecoration: 'underline', fontSize: 14 }}
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const thStyle: React.CSSProperties = {
  padding: '14px 16px',
  textAlign: 'left',
  fontWeight: 'bold',
  fontSize: 15,
  color: '#000',
  borderRight: '1px solid #888',
}

const tdStyle: React.CSSProperties = {
  padding: '14px 16px',
  fontSize: 14,
  color: '#333',
}
