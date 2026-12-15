// src/lib/session-client.ts (HANYA CLIENT)
import { jwtDecode } from 'jwt-decode'
import { AUTH_COOKIE_NAME } from '@/services/endpoint'

export function getClientAuthToken(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp('(^| )' + AUTH_COOKIE_NAME + '=([^;]+)'))
  return match ? decodeURIComponent(match[2]) : null
}

export function clearClientAuthCookie() {
  if (typeof document !== 'undefined') {
    document.cookie = `${AUTH_COOKIE_NAME}=; Max-Age=0; path=/`
  }
}

export interface JwtPayload {
  id_role?: string | number
  nama?: string
  email?: string
  exp?: number
  [key: string]: unknown
}

export function decodeToken(token: string): JwtPayload | null {
  try {
    return jwtDecode<JwtPayload>(token)
  } catch {
    return null
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = decodeToken(token)
  if (!payload?.exp) return false
  return payload.exp * 1000 < Date.now()
}

export function getUserFromToken(token: string): JwtPayload | null {
  if (isTokenExpired(token)) return null
  return decodeToken(token)
}
