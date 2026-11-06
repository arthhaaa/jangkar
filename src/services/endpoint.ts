// Daftar endpoint Laravel
export const ENDPOINTS = {
  // ============ AUTH ============
  LOGIN: '/v1/login',
  REGISTER: '/v1/register',
  LOGOUT: '/v1/logout',
  ME: '/v1/me',

  // ============ USER MANAGEMENT (Superadmin) ============
  USERS: '/v1/users',

  // ============ MASTER DATA ============
  DESA: '/v1/desa',
  MASTER_DATA: '/v1/masterdatas',
  WILAYAH_RESOLVE: '/v1/wilayah/resolve',

  // ============ GEOCODING ============
  GEOCODE_REVERSE: '/v1/geocode/reverse',
  GEOCODE_SEARCH: '/v1/geocode/search',

  // ============ LAPORAN ============
  LAPORAN_KEKERINGAN: '/v1/laporan-kekeringan',

  // ============ SURVEI ============
  SURVEI_LAPANGAN: '/v1/survei-lapangan',
} as const

// Cookie name untuk menyimpan token Sanctum
export const AUTH_COOKIE_NAME = 'auth_token'