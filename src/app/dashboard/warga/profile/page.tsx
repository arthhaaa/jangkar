import { getProfile } from '@/services/profile-server'
import ProfileFormWrapper from '@/components/ProfileFormWrapper'
import ProfileMapWrapper from '@/components/ProfileMapWrapper'

export default async function ProfilePage() {
  const user = await getProfile()

  if (!user) return <div style={{ padding: 40, textAlign: 'center' }}>Data user tidak ditemukan.</div>

  const lng = user.lokasi?.coordinates?.[0] ?? 113.7   
  const lat = user.lokasi?.coordinates?.[1] ?? -8.17

  return (
    // PADDING TOP DIPERBESAR MENJADI 120px AGAR TIDAK NABRAK NAVBAR
    <div style={{ padding: '120px 40px 40px', maxWidth: 1200, margin: '0 auto' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 24,
          alignItems: 'stretch', // Menyamakan tinggi kiri dan kanan
        }}
      >
        {/* KOLOM KIRI: FORM PROFIL */}
        <div>
          <ProfileFormWrapper user={user} />
        </div>

        {/* KOLOM KANAN: PETA & TOMBOL */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Wadah Peta (flex: 1 agar memenuhi ruang kosong) */}
          <div
            style={{
              background: '#fff',
              border: '2px solid #000',
              borderRadius: 8,
              overflow: 'hidden',
              flex: 1,          
              minHeight: 400,   
              position: 'relative'
            }}
          >
            <ProfileMapWrapper
              key={`${lat}-${lng}`}
              lat={lat} 
              lng={lng} 
              nama={user.nama_panjang} 
              alamat={user.alamat ?? ''} 
              user={user}
            />
          </div>

        </div>
      </div>
    </div>
  )
}