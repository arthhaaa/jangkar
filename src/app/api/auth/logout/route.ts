import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import apiClient from '@/services/api-client'
import { ENDPOINTS, AUTH_COOKIE_NAME } from '@/services/endpoint'

export async function POST() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

    if (token) {
      try {
        await apiClient.post(
          ENDPOINTS.LOGOUT,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        )
      } catch {
        // Abaikan error Laravel
      }
    }

    const response = NextResponse.json({
      success: true,
      message: 'Logout berhasil',
    })
    response.cookies.delete(AUTH_COOKIE_NAME)

    return response
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Logout gagal' },
      { status: 500 }
    )
  }
}