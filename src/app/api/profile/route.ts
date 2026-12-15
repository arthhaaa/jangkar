import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import apiClient from '@/services/api-client'
import { ENDPOINTS, AUTH_COOKIE_NAME } from '@/services/endpoint'
import { ROLE_FROM_LARAVEL, type UserProfile } from '@/types/user'
import { toApiErrorInfo } from '@/lib/api-error-info';


// GET /api/profile → ambil profile user yang login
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

    const userProfile: UserProfile = {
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

    return NextResponse.json(userProfile)  // ← langsung return user object (untuk kompatibilitas)
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    const status = apiError.response?.status ?? 500
    return NextResponse.json(
      { success: false, message: 'Gagal ambil profile' },
      { status }
    )
  }
}

// PUT /api/profile → update profile user
export async function PUT(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Belum login' },
        { status: 401 }
      )
    }

    const body = await req.json()

    // Dokumentasi Laravel menyediakan PUT/PATCH /api/v1/profile.
    const res = await apiClient.put(ENDPOINTS.PROFILE, body, {
      headers: { Authorization: `Bearer ${token}` },
    })

    return NextResponse.json({
      success: true,
      data: res.data.data ?? res.data,
    })
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    const status = apiError.response?.status ?? 500
    return NextResponse.json(
      { success: false, message: apiError.response?.data?.message ?? 'Gagal update profile' },
      { status }
    )
  }
}

export const PATCH = PUT
