'use client'

import { useState } from 'react'
import { MapPin } from 'lucide-react'
import LocationMap from './LocationMap'
import ModalPopup from './ModalPopup'
import { updateProfile } from '@/services/profile'
import { useRouter } from 'next/navigation'
import type { UserProfile } from '@/types/user'

interface Props {
  lat: number
  lng: number
  nama: string
  alamat: string
  user: UserProfile
}

export default function ProfileMapWrapper({ lat, lng, nama, alamat }: Props) {
  const router = useRouter()
  const [loadingLocation, setLoadingLocation] = useState(false)
  
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifType, setNotifType] = useState<'success' | 'error'>('success')
  const [notifMsg, setNotifMsg] = useState('')

  const handleUpdateLocation = async () => {
    if (!navigator.geolocation) {
      setNotifMsg('Browser Anda tidak mendukung GPS.')
      setNotifType('error')
      setNotifOpen(true)
      return
    }

    setLoadingLocation(true)

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const newLat = position.coords.latitude
          const newLng = position.coords.longitude
          
          await updateProfile({ 
            lokasi: { type: 'Point', coordinates: [newLng, newLat] } 
          } as any)
          
          setNotifMsg('Titik lokasi berhasil diperbarui!')
          setNotifType('success')
          
          // Beri jeda sedikit sebelum refresh agar data di DB benar-benar siap
          setTimeout(() => {
            router.refresh()
          }, 500)

        } catch (error) {
          setNotifMsg('Gagal menyimpan lokasi ke server.')
          setNotifType('error')
        } finally {
          setLoadingLocation(false)
          setNotifOpen(true)
        }
      },
      (error) => {
        setLoadingLocation(false)
        setNotifMsg('Izin lokasi ditolak. Aktifkan GPS di browser.')
        setNotifType('error')
        setNotifOpen(true)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, minHeight: 400 }}>
        {/* TAMBAHKAN KEY DI SINI JUGA */}
        <LocationMap 
          key={`${lat}-${lng}`} // <--- INI KUNCI RAHASIANYA
          lat={lat} 
          lng={lng} 
          nama={nama} 
          alamat={alamat} 
        />
      </div>
      
      <div style={{ padding: 16, borderTop: '1px solid #eee', background: '#f9f9f9' }}>
        <button 
          onClick={handleUpdateLocation} 
          disabled={loadingLocation} 
          style={{ 
            width: '100%',
            background: '#3b2a5a',
            color: '#fff',
            padding: '12px',
            border: 'none',
            borderRadius: '6px',
            fontWeight: 'bold',
            cursor: loadingLocation ? 'not-allowed' : 'pointer',
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '8px' 
          }}
        >
          <MapPin size={18} />
          {loadingLocation ? 'Memperbarui Lokasi...' : 'PERBARUI TITIK LOKASI'}
        </button>
      </div>

      <ModalPopup
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={notifMsg}
        type={notifType}
      />
    </div>
  )
}