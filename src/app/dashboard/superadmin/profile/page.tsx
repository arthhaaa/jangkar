import { getProfile } from '@/services/profile-server'
import ProfileFormWrapper from '@/components/ProfileFormWrapper'

export default async function ProfilePage() {
  const user = await getProfile()

  return (
    <div
      style={{
        padding: 40,
        maxWidth: 760,
        margin: '0 auto',
      }}
    >
      <ProfileFormWrapper user={user} />
    </div>
  )
}
