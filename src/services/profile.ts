import type { UserProfile } from '@/types/user'

// Fungsi untuk Server Component → butuh URL lengkap
export async function getProfile(): Promise<UserProfile> {
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

  const res = await fetch(`${baseUrl}/api/profile`, {
    cache: 'no-store',
  })
  if (!res.ok) throw new Error('Gagal ambil profile')
  return res.json()
}

// Fungsi untuk Client Component → boleh path relatif
export async function updateProfile(data: Partial<UserProfile>) {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Gagal update profile')
  return res.json()
}