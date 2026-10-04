import { getProfile } from '@/services/profile-server'
import ProfileFormWrapper from '@/components/ProfileFormWrapper'
import LocationMap from '@/components/LocationMap'

export default async function ProfilePage() {
  const user = await getProfile()

  // Ambil koordinat dari lokasi (GeoJSON Point)
  // Format: { type: 'Point', coordinates: [lng, lat] }
  const lng = user.lokasi?.coordinates?.[0] ?? 113.7   // default: Jember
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
        <LocationMap
          lat={lat}
          lng={lng}
          nama={user.nama_panjang}
          alamat={user.alamat ?? ''}
        />
      </div>
    </div>
  )
}