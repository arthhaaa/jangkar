import { cookies } from 'next/headers'
import { dummyUsers } from '@/data/dummyUsers'
import type { Role, UserProfile } from '@/types/user'

const COOKIE_NAME = 'mock_role'

export async function getCurrentRole(): Promise<Role> {
  const cookieStore = await cookies()   // ← INI KUNCINYA
  const role = cookieStore.get(COOKIE_NAME)?.value as Role | undefined
  return role && role in dummyUsers ? role : 'warga'
}

export async function getCurrentUser(): Promise<UserProfile> {
  return dummyUsers[await getCurrentRole()]
}