'use client'

import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { Loader2 } from 'lucide-react'
import { toApiErrorInfo } from '@/lib/api-error-info';


// Perbaikan ikon marker Leaflet default yang sering hilang di Next.js
delete (L.Icon.Default.prototype as L.Icon.Default & { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Ikon kustom merah untuk form
const formMarkerIcon = L.divIcon({
  className: 'custom-form-marker',
  html: `<div style="background-color: #ef4444; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
           <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
         </div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
})

interface PetaFormLokasiProps {
  lokasi: [number, number] | null;
  onLocationSelect: (lat: number, lng: number, dataWilayah: { id_desa: string; kecamatan: string; desa: string } | null) => void;
}

// Komponen untuk menangkap klik pada peta
function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng)
    }
  })
  return null
}

// Komponen untuk memindahkan peta (flyTo) saat koordinat berubah (misal dari tombol "Lokasi Saya")
function FlyToLocation({ center }: { center: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center && !isNaN(center[0]) && !isNaN(center[1])) {
      map.flyTo(center, 16, { duration: 1.5 }); // Zoom lebih dekat (16) agar presisi
    }
  }, [center, map]);
  return null;
}

export default function PetaFormLokasi({ lokasi, onLocationSelect }: PetaFormLokasiProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const defaultCenter: [number, number] = [-8.1724, 113.7008] // Default Jember
  const center = lokasi || defaultCenter

  const handleMapClick = async (lat: number, lng: number) => {
    setIsLoading(true)
    setErrorMsg(null)

    try {
      // Pastikan backend menerima format desimal standar
      const res = await fetch(`/api/proxy/wilayah/resolve?lat=${lat}&lng=${lng}`)
      
      if (!res.ok) throw new Error("Gagal mengambil data wilayah")
      
      const json = await res.json()
      const data = json.data || json 

      // Gunakan pengecekan yang lebih longgar terhadap nama field (antisipasi beda backend)
      const idDesa = data?.id_desa || data?.desa_id;
      const namaKec = data?.kecamatan || data?.nama_kecamatan;
      const namaDesa = data?.desa || data?.nama_desa;

      if (idDesa && namaKec && namaDesa) {
        onLocationSelect(lat, lng, {
          id_desa: String(idDesa),
          kecamatan: namaKec,
          desa: namaDesa
        })
      } else {
        setErrorMsg("Titik berada di luar area Jember.")
        onLocationSelect(lat, lng, null)
      }
    } catch (error) {
    const apiError = toApiErrorInfo(error);
      console.error(error)
      setErrorMsg(apiError.message || "Gagal mendeteksi wilayah.")
      onLocationSelect(lat, lng, null)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: '350px' }}>
      {/* Indikator Loading saat memanggil API */}
      {isLoading && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(255,255,255,0.7)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 className="animate-spin" size={32} color="#2563eb" />
          <p style={{ marginTop: 12, fontWeight: 600, color: '#1e293b' }}>Mendeteksi Wilayah...</p>
        </div>
      )}

      {/* Pesan Error jika di luar Jember / API Gagal */}
      {errorMsg && (
        <div style={{ position: 'absolute', top: 10, left: 10, right: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px', borderRadius: '8px', zIndex: 1000, fontSize: '13px', textAlign: 'center', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
          {errorMsg}
        </div>
      )}

      <MapContainer
        center={center}
        zoom={11}
        style={{ height: '100%', width: '100%', borderRadius: '12px', zIndex: 1 }}
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap'
        />
        
        <MapClickHandler onMapClick={handleMapClick} />
        <FlyToLocation center={lokasi} />

        {lokasi && (
          <Marker
            position={lokasi}
            icon={formMarkerIcon}
            draggable
            eventHandlers={{
              dragend: (event) => {
                const { lat, lng } = event.target.getLatLng();
                void handleMapClick(lat, lng);
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  )
}
