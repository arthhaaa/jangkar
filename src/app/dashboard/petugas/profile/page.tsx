import { getProfile } from '@/services/profile'
import ProfileFormWrapper from '@/components/ProfileFormWrapper'
import Header from '@/components/Header'
import LocationMap from '@/components/LocationMap'

export default async function ProfilePage() {
  const user = await getProfile()

  return (
    <div
      style={{
        fontFamily: 'sans-serif',
        minHeight: '100vh',
        background: '#f0f0f0',
      }}
    >
      <Header />

      <main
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
            lat={user.lat}
            lng={user.lng}
            nama={user.nama}
            alamat={user.alamat}
          />
        </div>
      </main>
    </div>
  )
}