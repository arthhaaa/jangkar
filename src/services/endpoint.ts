// Daftar endpoint Laravel
export const ENDPOINTS = {
  // ============ AUTH ============
  LOGIN: '/login',
  REGISTER: '/register',
  LOGOUT: '/logout',
  ME: '/me',

  // ============ USER MANAGEMENT (Superadmin) ============
  USERS: '/users',

  // ============ MASTER DATA ============
  DESA: '/desa',
  MASTER_DATA: '/masterdatas',
  WILAYAH_RESOLVE: '/wilayah/resolve',

  // ============ GEOCODING ============
  GEOCODE_REVERSE: '/geocode/reverse',
  GEOCODE_SEARCH: '/geocode/search',

  // ============ LAPORAN ============
  LAPORAN_KEKERINGAN: '/laporan-kekeringan',

  // ============ SURVEI ============
  SURVEI_LAPANGAN: '/survei-lapangan',
} as const

// Cookie name untuk menyimpan token Sanctum
export const AUTH_COOKIE_NAME = 'auth_token'