import type { ProfileUpdatePayload } from '@/types/user'

/**
 * Update profile — dipakai di CLIENT COMPONENT.
 * Fetch ke BFF Next.js (cookie otomatis dari browser).
 */
export async function updateProfile(data: ProfileUpdatePayload) {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({}))
    throw new Error(error.message ?? 'Gagal update profile')
  }

  return res.json()
}
