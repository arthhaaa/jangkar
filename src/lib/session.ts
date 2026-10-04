import { cookies } from 'next/headers'
import { AUTH_COOKIE_NAME } from '@/services/endpoint'

// Ambil token dari cookie (server-side)
export async function getAuthToken(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null
}

// Set token ke cookie (dipanggil dari route handler)
export async function setAuthCookie(token: string) {
  const cookieStore = await cookies()
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,                // tidak bisa diakses JavaScript
    secure: process.env.NODE_ENV === 'production',  // HTTPS only di production
    sameSite: 'lax',               // CSRF protection
    path: '/',
    maxAge: 60 * 60 * 24 * 7,      // 7 hari
  })
}

// Hapus token cookie
export async function clearAuthCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(AUTH_COOKIE_NAME)
}