'use client'

import { useRouter } from 'next/navigation'
import ProfileForm from './ProfileForm'
import { updateProfile } from '@/services/profile'
import type { UserProfile } from '@/types/user'

export default function ProfileFormWrapper({ user }: { user: UserProfile }) {
  const router = useRouter()

  const handleSave = async (data: Partial<UserProfile>) => {
    await updateProfile(data)
    router.refresh()
  }

  return <ProfileForm user={user} onSave={handleSave} />
}