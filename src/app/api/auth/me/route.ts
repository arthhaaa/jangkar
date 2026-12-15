import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import apiClient from '@/services/api-client'
import { ENDPOINTS, AUTH_COOKIE_NAME } from '@/services/endpoint'
import { ROLE_FROM_LARAVEL, type UserProfile } from '@/types/user'
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Belum login' },
        { status: 401 }
      )
    }

    const laravelRes = await apiClient.get(ENDPOINTS.ME, {
      headers: { Authorization: `Bearer ${token}` },
    })

    const user = laravelRes.data.data ?? laravelRes.data

    // Handle 2 format field role: 'id_role' atau 'role'
    const rawRole = user.id_role ?? user.role

    // Parse lokasi (mungkin string GeoJSON atau object)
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

    const userProfile: UserProfile = {
      id: user.id,
      email: user.email,
      nama_panjang: user.nama_panjang,
      nik: user.nik ?? null,
      alamat: user.alamat ?? null,
      no_hp: user.no_hp ?? null,
      id_role: rawRole,
      role: ROLE_FROM_LARAVEL[rawRole] ?? 'warga',
      is_active: user.is_active ?? true,
      lokasi,
    }

    return NextResponse.json({
      success: true,
      data: userProfile,
    })
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error('=== ME ERROR ===')
    console.error(apiError.message)
    console.error(apiError.response?.data)

    const status = apiError.response?.status ?? 500
    return NextResponse.json(
      { success: false, message: 'Gagal ambil data user' },
      { status }
    )
  }
}