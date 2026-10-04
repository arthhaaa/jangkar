import { getProfile } from '@/services/profile-server'
import ProfileFormWrapper from '@/components/ProfileFormWrapper'
import LocationMapWrapper from '@/components/LocationMapWrapper'

export default async function ProfilePage() {
  const user = await getProfile()

  const lng = user.lokasi?.coordinates?.[0] ?? 113.7
  const lat = user.lokasi?.coordinates?.[1] ?? -8.17

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 24,
        padding: 40,
        maxWidth: 1200,
        margin: '0 auto',
      }}
    >
      <div>
        <ProfileFormWrapper user={user} />
      </div>
      <div
        style={{
          background: '#fff',
          border: '2px solid #000',
          borderRadius: 8,
          overflow: 'hidden',
          minHeight: 500,
        }}
      >
        <LocationMapWrapper
          lat={lat}
          lng={lng}
          nama={user.nama_panjang}
          alamat={user.alamat ?? ''}
        />
      </div>
    </div>
  )
}