// Role yang tersedia di aplikasi
export type Role = 'superadmin' | 'admin' | 'petugas' | 'warga'

// Mapping dari role Laravel (id_role) ke Role Next.js
export const ROLE_FROM_LARAVEL: Record<string, Role> = {
  sadm: 'superadmin',
  adm: 'admin',
  ptg: 'petugas',
  wrg: 'warga',
}

// Mapping dari Role Next.js ke role Laravel
export const ROLE_TO_LARAVEL: Record<Role, string> = {
  superadmin: 'sadm',
  admin: 'adm',
  petugas: 'ptg',
  warga: 'wrg',
}

// GeoJSON Point (dari PostGIS)
export interface GeoJSONPoint {
  type: 'Point'
  coordinates: [number, number]  // [longitude, latitude]
}

// User profile (dari response Laravel /api/me)
export interface UserProfile {
  id: string
  email: string
  nama_panjang: string
  nik: string | null
  alamat: string | null
  no_hp: string | null
  id_role: string
  role: Role
  is_active: boolean
  lokasi: GeoJSONPoint | null       // ← TAMBAH INI
}

export type ProfileUpdatePayload = Partial<UserProfile> & {
  password_lama?: string
  password?: string
}

// Response login dari Laravel
export interface LoginResponse {
  success: boolean
  message: string
  data: {
    user: {
      id: string
      nama_panjang: string
      email: string
      id_role: string
    }
    access_token: string
    token_type: string
  }
}
