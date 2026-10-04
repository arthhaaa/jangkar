import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'
import { ENDPOINTS, AUTH_COOKIE_NAME } from '@/services/endpoint'
import { ROLE_FROM_LARAVEL, type UserProfile } from '@/types/user'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email dan password wajib diisi.' },
        { status: 422 }
      )
    }

    const laravelRes = await apiClient.post(ENDPOINTS.LOGIN, { email, password })
    const responseData = laravelRes.data

    // Handle 2 format response (flat atau nested)
    const user = responseData.data?.user ?? responseData.user
    const access_token = responseData.data?.access_token ?? responseData.access_token

    if (!user || !access_token) {
      return NextResponse.json(
        { success: false, message: 'Response tidak valid.' },
        { status: 500 }
      )
    }

    // Handle 2 format role: 'id_role' atau 'role'
    const rawRole = user.id_role ?? user.role
    const role = ROLE_FROM_LARAVEL[rawRole] ?? 'warga'

    const userProfile: UserProfile = {
      id: user.id,
      email: user.email,
      nama_panjang: user.nama_panjang,
      nik: user.nik ?? null,
      alamat: user.alamat ?? null,
      no_hp: user.no_hp ?? null,
      id_role: rawRole,
      role: role,
      is_active: user.is_active ?? true,
      lokasi: user.lokasi ?? null,
    }

    const response = NextResponse.json({
      success: true,
      message: 'Login berhasil',
      data: { user: userProfile },
    })

    // SET COOKIE
    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: access_token,
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
  } catch (error: any) {
    console.error('=== LOGIN ERROR ===')
    console.error(error.message)
    console.error(error.response?.data)

    const status = error.response?.status ?? 500
    const message =
      error.response?.data?.message ??
      error.response?.data?.errors?.email?.[0] ??
      'Login gagal. Coba lagi.'

    return NextResponse.json(
      { success: false, message },
      { status }
    )
  }
}