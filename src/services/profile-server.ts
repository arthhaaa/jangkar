import { cookies } from 'next/headers'
import apiClient from './api-client'
import { ENDPOINTS, AUTH_COOKIE_NAME } from './endpoint'
import { ROLE_FROM_LARAVEL, type UserProfile } from '@/types/user'

/**
 * Ambil profile user yang sedang login.
 * HANYA untuk SERVER COMPONENT — baca cookie langsung, panggil Laravel.
 */
export async function getProfile(): Promise<UserProfile> {
  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

  if (!token) {
    throw new Error('Belum login')
  }

  const res = await apiClient.get(ENDPOINTS.PROFILE, {
    headers: { Authorization: `Bearer ${token}` },
  })

  const user = res.data.data ?? res.data

  let lokasi = null
  if (user.lokasi) {
    try {
      lokasi = typeof user.lokasi === 'string'
        ? JSON.parse(user.lokasi)
        : user.lokasi
    } catch {
      lokasi = null
    }
  }

  return {
    id: user.id,
    email: user.email,
    nama_panjang: user.nama_panjang,
    nik: user.nik ?? null,
    alamat: user.alamat ?? null,
    no_hp: user.no_hp ?? null,
    id_role: user.id_role,
    role: ROLE_FROM_LARAVEL[user.id_role] ?? 'warga',
    is_active: user.is_active ?? true,
    lokasi,
  }
}
