'use client'

import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, GeoJSON, Marker, useMap, ScaleControl, Popup, Pane, useMapEvents, Circle } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { Layers, Plus, Minus, Home, Crosshair, Map as MapIcon, Radar, AlertTriangle, Zap, Droplets } from 'lucide-react'

// ==========================================
// 1. KONFIGURASI ICON KUSTOM
// ==========================================
const centerIcon = L.divIcon({
  className: 'custom-div-icon',
  html: `<div style="background-color: white; border-radius: 50%; padding: 4px; box-shadow: 0 2px 6px rgba(0,0,0,0.3); display: flex; justify-content: center; align-items: center;">
           <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L22 20H2L12 2Z"/></svg>
         </div>`,
  iconSize: [24, 24], iconAnchor: [12, 12]
})

const surveyIcon = L.divIcon({
  className: 'custom-survey-icon',
  html: `<div style="background-color: #b91c1c; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
           <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
         </div>`,
  iconSize: [40, 40], iconAnchor: [20, 40],
})

const iconKekeringan = L.divIcon({
  className: 'custom-kekeringan-icon',
  html: `<div style="background-color: #f59e0b; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.4); border-radius: 4px; transform: rotate(45deg);">
           <div style="transform: rotate(-45deg); color: white; font-weight: bold; font-size: 16px;">⚠</div>
         </div>`,
  iconSize: [30, 30], iconAnchor: [15, 15],
})

const iconDroping = L.divIcon({
  className: 'custom-droping-icon',
  html: `<div style="background-color: #3b82f6; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.4); border-radius: 50% 50% 50% 0; transform: rotate(-45deg);">
           <div style="transform: rotate(45deg); color: white; font-weight: bold; font-size: 16px;">💧</div>
         </div>`,
  iconSize: [30, 30], iconAnchor: [15, 30],
})

const iconGeolistrik = L.divIcon({
  className: 'custom-geolistrik-icon',
  html: `<div style="background-color: #10b981; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.4); border-radius: 4px; transform: rotate(45deg);">
           <div style="transform: rotate(-45deg); color: white; font-weight: bold; font-size: 16px;">⚡</div>
         </div>`,
  iconSize: [30, 30], iconAnchor: [15, 15],
})

const btnStyle: React.CSSProperties = {
  width: 40, height: 40, background: 'white', border: 'none', borderRadius: 8,
  boxShadow: '0 2px 8px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', 
  justifyContent: 'center', cursor: 'pointer', color: '#333', transition: '0.2s'
}

// ==========================================
// 2. KOMPONEN BANTUAN
// ==========================================
function FlyToLocation({ targetLocation }: { targetLocation?: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (targetLocation) {
      map.flyTo(targetLocation, 15, { duration: 1.5 });
    }
  }, [targetLocation, map]);
  return null;
}

function ResizeMap() {
  const map = useMap();
  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
    }, 500);
  }, [map]);
  return null;
}

function MapControls({ 
  showPanel, 
  togglePanel, 
  hideLayerPanel,
  isRadiusActive,
  onToggleRadius
}: { 
  showPanel: boolean, 
  togglePanel: () => void, 
  hideLayerPanel?: boolean,
  isRadiusActive: boolean,
  onToggleRadius: () => void
}) {
  const map = useMap()
  return (
    <div style={{ position: 'absolute', top: 100, right: 20, zIndex: 1000, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {!hideLayerPanel && (
        <button 
          onClick={togglePanel} 
          style={{ ...btnStyle, background: showPanel ? '#c54e0e' : 'white', color: showPanel ? 'white' : '#333' }} 
          title="Tampilkan Layer"
        >
          <Layers size={18} />
        </button>
      )}
      {!hideLayerPanel && (
        <button 
          onClick={onToggleRadius} 
          style={{ 
            ...btnStyle, 
            background: isRadiusActive ? '#16a34a' : 'white', 
            color: isRadiusActive ? 'white' : '#333' 
          }} 
          title={isRadiusActive ? "Matikan Radius 5km" : "Aktifkan Radius 5km"}
        >
          <Radar size={18} />
        </button>
      )}
      <button onClick={() => map.zoomIn()} style={btnStyle}><Plus size={18} /></button>
      <button onClick={() => map.zoomOut()} style={btnStyle}><Minus size={18} /></button>
      <button onClick={() => map.setView([-8.1724, 113.7008], 10)} style={btnStyle}><Home size={18} /></button>
      <button onClick={() => navigator.geolocation.getCurrentPosition((pos) => map.setView([pos.coords.latitude, pos.coords.longitude], 14))} style={btnStyle}><Crosshair size={18} /></button>
    </div>
  )
}

function MapClickHandler({ onMapClick }: { onMapClick?: (latlng: {lat: number, lng: number}) => void }) {
  useMapEvents({
    click(e) {
      if (onMapClick) onMapClick(e.latlng)
    }
  })
  return null
}

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function RadiusMapClickHandler({ onSelect }: { onSelect: (latlng: {lat: number, lng: number}) => void }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng)
    }
  })
  return null
}

// ==========================================
// 3. KOMPONEN UTAMA
// ==========================================
interface PetaProps {
  role: 'warga' | 'petugas' | 'admin';
  targetLocation?: [number, number] | null;
  loading?: boolean;
  laporanList?: any[];
  onMarkerClick?: (laporan: any) => void;
  onMapClick?: (latlng: {lat: number, lng: number}) => void;
  isModeLapor?: boolean; 
}

export default function PetaInteraktif({ 
  role,
  targetLocation, 
  loading, 
  laporanList = [], 
  onMarkerClick,
  onMapClick,
  isModeLapor = false
}: PetaProps) {
  const [geoKecamatan, setGeoKecamatan] = useState<any>(null)
  const [geoDesa, setGeoDesa] = useState<any>(null)
  
  const [showKecamatan, setShowKecamatan] = useState(true)
  const [showDesa, setShowDesa] = useState(false)
  const [mapType, setMapType] = useState<'osm' | 'satelit'>('osm')
  
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const [selectedKec, setSelectedKec] = useState<string | null>(null)
  const [mouseCoords, setMouseCoords] = useState({ lat: -8.1724, lng: 113.7008 })

  // ✅ State radius
  const [isRadiusActive, setIsRadiusActive] = useState(false)
  const [radiusCenter, setRadiusCenter] = useState<[number, number] | null>(null)
  const [nearbyLaporan, setNearbyLaporan] = useState<any[]>([])

  // ✅ State filter jenis pelaporan (default: semua aktif)
  const [filterJenis, setFilterJenis] = useState<{
    kekeringan: boolean;
    geolistrik: boolean;
    droping: boolean;
  }>({
    kekeringan: true,
    geolistrik: true,
    droping: true,
  })
  
  const hideLayerPanel = isModeLapor;
  const RADIUS_METERS = 5000

  useEffect(() => {
    if (!hideLayerPanel) {
      fetch('/api/v1/peta/poligon-kecamatan')
        .then(res => res.json())
        .then(data => setGeoKecamatan(data.data || data))
        .catch(err => console.error("Gagal load poligon kecamatan:", err))

      fetch('/api/v1/peta/poligon-desa')
        .then(res => res.json())
        .then(data => setGeoDesa(data.data || data))
        .catch(err => console.error("Gagal load poligon desa:", err))
    }
  }, [hideLayerPanel])

  const kecBaseStyle = { fillColor: '#f59e0b', weight: 1.5, opacity: 1, color: 'white', fillOpacity: 0.15 }
  const kecActiveStyle = { ...kecBaseStyle, fillColor: '#ea580c', weight: 2.5, fillOpacity: 0.5 }
  const desaStyle = { fillColor: 'transparent', weight: 1.5, opacity: 0.8, color: '#3b82f6', fillOpacity: 0 }

  const centerLat = targetLocation ? targetLocation[0] : -8.1724
  const centerLng = targetLocation ? targetLocation[1] : 113.7008

  const getIconByJenis = (jenis: string) => {
    if (jenis === 'droping' || jenis === 'droping_air') return iconDroping;
    if (jenis === 'geolistrik') return iconGeolistrik;
    return iconKekeringan; 
  }

  // ✅ Normalisasi jenis laporan
  const normalizeJenis = (jenis: string | undefined): 'kekeringan' | 'geolistrik' | 'droping' => {
    if (!jenis) return 'kekeringan'
    const j = jenis.toLowerCase()
    if (j === 'droping' || j === 'droping_air' || j === 'dropping') return 'droping'
    if (j === 'geolistrik') return 'geolistrik'
    return 'kekeringan'
  }

  // ✅ Laporan yang sudah difilter berdasarkan jenis
  const filteredLaporan = laporanList.filter((laporan) => {
    const jenis = normalizeJenis(laporan.jenis_laporan)
    return filterJenis[jenis]
  })

  // ✅ Hitung jumlah per jenis (untuk badge di panel)
  const countByJenis = {
    kekeringan: laporanList.filter(l => normalizeJenis(l.jenis_laporan) === 'kekeringan').length,
    geolistrik: laporanList.filter(l => normalizeJenis(l.jenis_laporan) === 'geolistrik').length,
    droping: laporanList.filter(l => normalizeJenis(l.jenis_laporan) === 'droping').length,
  }

  const handleToggleRadius = () => {
    if (isRadiusActive) {
      setIsRadiusActive(false)
      setRadiusCenter(null)
      setNearbyLaporan([])
    } else {
      setIsRadiusActive(true)
      setRadiusCenter(null)
      setNearbyLaporan([])
    }
  }

  const handleRadiusSelect = (latlng: {lat: number, lng: number}) => {
    if (!isRadiusActive) return
    const center: [number, number] = [latlng.lat, latlng.lng]
    setRadiusCenter(center)

    // ✅ Gunakan filteredLaporan agar konsisten dengan filter aktif
    const found = filteredLaporan.filter((laporan) => {
      let coords = laporan.koordinat
      if (coords && typeof coords === 'object' && !Array.isArray(coords) && coords.coordinates) {
        coords = coords.coordinates
      }
      if (!Array.isArray(coords) || coords.length < 2) return false
      const lat = coords[1]
      const lng = coords[0]
      if (isNaN(lat) || isNaN(lng)) return false
      const dist = getDistance(latlng.lat, latlng.lng, lat, lng)
      return dist <= RADIUS_METERS
    })

    setNearbyLaporan(found)
  }

  // ✅ Re-hitung nearbyLaporan saat filter berubah & radius aktif
  useEffect(() => {
    if (isRadiusActive && radiusCenter) {
      const found = filteredLaporan.filter((laporan) => {
        let coords = laporan.koordinat
        if (coords && typeof coords === 'object' && !Array.isArray(coords) && coords.coordinates) {
          coords = coords.coordinates
        }
        if (!Array.isArray(coords) || coords.length < 2) return false
        const lat = coords[1]
        const lng = coords[0]
        if (isNaN(lat) || isNaN(lng)) return false
        const dist = getDistance(radiusCenter[0], radiusCenter[1], lat, lng)
        return dist <= RADIUS_METERS
      })
      setNearbyLaporan(found)
    }
  }, [filterJenis, radiusCenter, isRadiusActive])

  const toggleFilter = (jenis: 'kekeringan' | 'geolistrik' | 'droping') => {
    setFilterJenis(prev => ({ ...prev, [jenis]: !prev[jenis] }))
  }

  if (loading) {
    return (
      <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' }}>
        <p>Memuat Peta...</p>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', width: '100%', position: 'relative', overflow: 'hidden' }}>
      
      <style>{`
        .label-kecamatan {
          background: transparent !important; border: none !important; box-shadow: none !important;
          color: #fff !important; font-weight: 800 !important; font-size: 13px !important;
          text-shadow: 1px 1px 3px #000, -1px -1px 3px #000, 1px -1px 3px #000, -1px 1px 3px #000 !important;
          text-align: center;
        }
        .label-desa {
          background: transparent !important; border: none !important; box-shadow: none !important;
          color: #e2e8f0 !important; font-weight: 600 !important; font-size: 10px !important;
          text-shadow: 1px 1px 2px #000, -1px -1px 2px #000 !important;
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.05); opacity: 0.3; }
          100% { transform: scale(1); opacity: 0.6; }
        }
        .radius-pulse {
          animation: pulse 2s ease-in-out infinite;
          transform-origin: center;
        }
        .filter-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.15s;
          user-select: none;
        }
        .filter-row:hover {
          background: #f9fafb;
        }
        .filter-row.active {
          background: #f0fdf4;
        }
      `}</style>

      <MapContainer
        key={mapType} 
        center={[centerLat, centerLng]} 
        zoom={targetLocation ? 15 : 10}
        style={{ height: '100%', width: '100%', zIndex: 1 }}
        zoomControl={false}
        // @ts-ignore
        whenReady={(e: any) => {
          e.target.on('mousemove', (event: any) => {
            setMouseCoords({ lat: event.latlng.lat, lng: event.latlng.lng })
          })
        }}
      >
        <ResizeMap />
        <FlyToLocation targetLocation={targetLocation} />

        {mapType === 'osm' ? (
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
        ) : (
          <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution='&copy; Esri' />
        )}

        {role === 'warga' && onMapClick && !isRadiusActive && (
          <MapClickHandler onMapClick={onMapClick} />
        )}

        {isRadiusActive && (
          <RadiusMapClickHandler onSelect={handleRadiusSelect} />
        )}

        {!hideLayerPanel && (
          <>
            <Pane name="desa-pane" style={{ zIndex: 400 }}>
              {showDesa && geoDesa && (
                <GeoJSON 
                  data={geoDesa} 
                  style={desaStyle} 
                  onEachFeature={(f, l) => {
                    const nama = f.properties?.nama_desa || 'Tanpa Nama'
                    l.bindTooltip(nama, { permanent: true, direction: 'center', className: 'label-desa' })
                  }} 
                />
              )}
            </Pane>

            <Pane name="kecamatan-pane" style={{ zIndex: 410 }}>
              {showKecamatan && geoKecamatan && (
                <GeoJSON 
                  data={geoKecamatan} 
                  style={(f) => f?.properties?.nama_kecamatan === selectedKec ? kecActiveStyle : kecBaseStyle} 
                  onEachFeature={(f, l) => {
                    const nama = f.properties?.nama_kecamatan || 'Tanpa Nama'
                    l.bindTooltip(nama, { permanent: true, direction: 'center', className: 'label-kecamatan' })
                    l.on('click', () => {
                      if (!isRadiusActive) setSelectedKec(nama)
                    })
                  }} 
                />
              )}
            </Pane>
          </>
        )}

        {isRadiusActive && radiusCenter && (
          <Pane name="radius-pane" style={{ zIndex: 450 }}>
            <Circle
              center={radiusCenter}
              radius={RADIUS_METERS}
              pathOptions={{
                color: '#16a34a',
                fillColor: '#22c55e',
                fillOpacity: 0.15,
                weight: 2,
                dashArray: '8 6',
              }}
            />
            <Circle
              center={radiusCenter}
              radius={RADIUS_METERS}
              pathOptions={{
                color: '#16a34a',
                fillColor: '#22c55e',
                fillOpacity: 0.05,
                weight: 1,
              }}
            />
            <Marker 
              position={radiusCenter} 
              icon={L.divIcon({
                className: 'radius-center',
                html: `<div style="background:#16a34a;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
                iconSize: [20, 20],
                iconAnchor: [10, 10],
              })}
            />
          </Pane>
        )}

        {/* ✅ Render marker hanya dari laporan yang lolos filter */}
        <Pane name="laporan-pane" style={{ zIndex: 500 }}>
          {filteredLaporan.map((laporan, index) => {
            let coords = laporan.koordinat;
            
            if (coords && typeof coords === 'object' && !Array.isArray(coords) && coords.coordinates) {
              coords = coords.coordinates;
            }

            if (!Array.isArray(coords) || coords.length < 2) return null;

            const lat = coords[1]; 
            const lng = coords[0]; 

            if (isNaN(lat) || isNaN(lng)) return null;

            const isInsideRadius = radiusCenter 
              ? getDistance(radiusCenter[0], radiusCenter[1], lat, lng) <= RADIUS_METERS
              : false

            return (
              <Marker
                key={laporan.id || index}
                position={[lat, lng]}
                icon={getIconByJenis(laporan.jenis_laporan)}
                eventHandlers={{
                  click: () => {
                    if (onMarkerClick) onMarkerClick(laporan);
                  },
                }}
              >
                {!isModeLapor && (
                  <Popup>
                    <div style={{ fontFamily: 'sans-serif', fontSize: '12px' }}>
                      <b>{laporan.id}</b><br/>
                      {laporan.nama_pelapor || laporan.namaPelapor || "Tanpa Nama"}<br/>
                      {isInsideRadius && (
                        <span style={{ color: '#16a34a', fontWeight: 600 }}>
                          ✓ Dalam radius 5km
                        </span>
                      )}
                      {!isInsideRadius && radiusCenter && (
                        <span style={{ color: '#9ca3af' }}>
                          Di luar radius
                        </span>
                      )}
                      {!radiusCenter && <i>Klik untuk melihat detail</i>}
                    </div>
                  </Popup>
                )}
              </Marker>
            );
          })}
        </Pane>

        <Pane name="marker-pane" style={{ zIndex: 600 }}>
          {targetLocation && (
            <Marker position={targetLocation} icon={surveyIcon}>
              <Popup>
                <div style={{ fontFamily: 'sans-serif', padding: '4px' }}>
                  <strong style={{ color: '#b91c1c', fontSize: '14px' }}>
                    {role === 'petugas' ? 'Lokasi Tugas Anda' : 'Lokasi Laporan'}
                  </strong>
                </div>
              </Popup>
            </Marker>
          )}
        </Pane>

        <ScaleControl position="bottomleft" />
        <MapControls 
          showPanel={isPanelOpen} 
          togglePanel={() => setIsPanelOpen(!isPanelOpen)} 
          hideLayerPanel={hideLayerPanel}
          isRadiusActive={isRadiusActive}
          onToggleRadius={handleToggleRadius}
        />
      </MapContainer>

      {/* ✅ Info Panel Radius */}
      {isRadiusActive && (
        <div style={{
          position: 'absolute',
          top: 100,
          left: 20,
          zIndex: 1000,
          background: 'white',
          borderRadius: 10,
          padding: '14px 18px',
          boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
          fontSize: 13,
          minWidth: 200,
          borderLeft: '4px solid #16a34a',
        }}>
          <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Radar size={16} color="#16a34a" /> Radius 5km
          </div>
          {!radiusCenter ? (
            <p style={{ margin: 0, color: '#666', fontSize: 12 }}>
              Klik pada peta untuk memilih titik pusat pencarian.
            </p>
          ) : (
            <>
              <p style={{ margin: '0 0 8px', color: '#666', fontSize: 12 }}>
                Pusat: {radiusCenter[0].toFixed(4)}, {radiusCenter[1].toFixed(4)}
              </p>
              <div style={{
                background: nearbyLaporan.length > 0 ? '#dcfce7' : '#fef3c7',
                color: nearbyLaporan.length > 0 ? '#166534' : '#92400e',
                padding: '8px 12px',
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 13,
                marginBottom: 8,
              }}>
                {nearbyLaporan.length > 0
                  ? `📍 ${nearbyLaporan.length} laporan ditemukan`
                  : '⚠️ Tidak ada laporan dalam radius 5km'}
              </div>
              {nearbyLaporan.length > 0 && (
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {nearbyLaporan.map((l, i) => {
                    let c = l.koordinat
                    if (c && typeof c === 'object' && !Array.isArray(c) && c.coordinates) c = c.coordinates
                    const lat = c[1], lng = c[0]
                    const dist = getDistance(radiusCenter[0], radiusCenter[1], lat, lng)
                    return (
                      <div
                        key={l.id || i}
                        style={{
                          padding: '6px 8px',
                          borderBottom: '1px solid #f0f0f0',
                          fontSize: 11,
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ fontWeight: 600, color: '#333' }}>
                          {l.jenis_laporan || 'kekeringan'} - {(dist / 1000).toFixed(2)} km
                        </div>
                        <div style={{ color: '#888', fontSize: 10 }}>
                          {l.nama_pelapor || l.namaPelapor || 'Tanpa Nama'}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              <button
                onClick={() => {
                  setRadiusCenter(null)
                  setNearbyLaporan([])
                }}
                style={{
                  marginTop: 8,
                  width: '100%',
                  padding: '6px',
                  background: '#f3f4f6',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: 11,
                  color: '#666',
                }}
              >
                Reset Titik Pusat
              </button>
            </>
          )}
          <button
            onClick={handleToggleRadius}
            style={{
              marginTop: 6,
              width: '100%',
              padding: '6px',
              background: '#dc2626',
              border: 'none',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 11,
              color: 'white',
              fontWeight: 600,
            }}
          >
            Matikan Radius
          </button>
        </div>
      )}

      {/* ✅ Panel Layer dengan Filter Jenis Laporan */}
      {!hideLayerPanel && isPanelOpen && (
        <div style={{ 
          position: 'absolute', top: 148, right: 20, zIndex: 1000, 
          background: 'white', borderRadius: 10, padding: '16px', 
          boxShadow: '0 4px 15px rgba(0,0,0,0.15)', fontSize: 13, width: 240,
          maxHeight: 'calc(100vh - 200px)', overflowY: 'auto',
          animation: 'fadeIn 0.2s ease-in-out'
        }}>
          {/* Peta Dasar */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}>
              <MapIcon size={16} /> Peta Dasar
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
              <input type="radio" name="mapType" checked={mapType === 'osm'} onChange={() => setMapType('osm')} />
              Jalan Raya (OSM)
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="radio" name="mapType" checked={mapType === 'satelit'} onChange={() => setMapType('satelit')} />
              Citra Satelit
            </label>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          {/* Layer Wilayah */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Layers size={16} /> Layer Wilayah
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={showKecamatan} onChange={() => setShowKecamatan(!showKecamatan)} />
              <span style={{ width: 12, height: 12, background: '#f59e0b', borderRadius: 2, border: '1px solid #fff' }}></span>
              Batas Kecamatan
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={showDesa} onChange={() => setShowDesa(!showDesa)} />
              <span style={{ width: 12, height: 12, border: '2px solid #3b82f6', borderRadius: 2 }}></span>
              Batas Desa
            </label>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          {/* ✅ Filter Jenis Pelaporan */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={16} /> Jenis Pelaporan
            </div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>
              Pilih jenis laporan yang ditampilkan
            </div>

            {/* Kekeringan */}
            <div 
              className={`filter-row ${filterJenis.kekeringan ? 'active' : ''}`}
              onClick={() => toggleFilter('kekeringan')}
            >
              <input 
                type="checkbox" 
                checked={filterJenis.kekeringan} 
                onChange={() => toggleFilter('kekeringan')}
                onClick={(e) => e.stopPropagation()}
                style={{ cursor: 'pointer' }}
              />
              <div style={{
                width: 24, height: 24,
                background: '#f59e0b',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid white',
                borderRadius: 4,
                transform: 'rotate(45deg)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                flexShrink: 0,
              }}>
                <div style={{ transform: 'rotate(-45deg)', color: 'white', fontWeight: 'bold', fontSize: 12 }}>⚠</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: filterJenis.kekeringan ? '#111' : '#9ca3af' }}>
                  Kekeringan
                </div>
                <div style={{ fontSize: 10, color: '#888' }}>{countByJenis.kekeringan} laporan</div>
              </div>
            </div>

            {/* Geolistrik */}
            <div 
              className={`filter-row ${filterJenis.geolistrik ? 'active' : ''}`}
              onClick={() => toggleFilter('geolistrik')}
            >
              <input 
                type="checkbox" 
                checked={filterJenis.geolistrik} 
                onChange={() => toggleFilter('geolistrik')}
                onClick={(e) => e.stopPropagation()}
                style={{ cursor: 'pointer' }}
              />
              <div style={{
                width: 24, height: 24,
                background: '#10b981',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid white',
                borderRadius: 4,
                transform: 'rotate(45deg)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                flexShrink: 0,
              }}>
                <div style={{ transform: 'rotate(-45deg)', color: 'white', fontWeight: 'bold', fontSize: 12 }}>⚡</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: filterJenis.geolistrik ? '#111' : '#9ca3af' }}>
                  Geolistrik
                </div>
                <div style={{ fontSize: 10, color: '#888' }}>{countByJenis.geolistrik} laporan</div>
              </div>
            </div>

            {/* Dropping */}
            <div 
              className={`filter-row ${filterJenis.droping ? 'active' : ''}`}
              onClick={() => toggleFilter('droping')}
            >
              <input 
                type="checkbox" 
                checked={filterJenis.droping} 
                onChange={() => toggleFilter('droping')}
                onClick={(e) => e.stopPropagation()}
                style={{ cursor: 'pointer' }}
              />
              <div style={{
                width: 24, height: 24,
                background: '#3b82f6',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid white',
                borderRadius: '50% 50% 50% 0',
                transform: 'rotate(-45deg)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                flexShrink: 0,
              }}>
                <div style={{ transform: 'rotate(45deg)', color: 'white', fontWeight: 'bold', fontSize: 10 }}>💧</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: filterJenis.droping ? '#111' : '#9ca3af' }}>
                  Dropping Air
                </div>
                <div style={{ fontSize: 10, color: '#888' }}>{countByJenis.droping} laporan</div>
              </div>
            </div>

            {/* Tombol "Tampilkan Semua" */}
            <button
              onClick={() => setFilterJenis({ kekeringan: true, geolistrik: true, droping: true })}
              style={{
                marginTop: 8,
                width: '100%',
                padding: '6px 10px',
                background: '#f3f4f6',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 11,
                color: '#374151',
                fontWeight: 600,
              }}
            >
              Tampilkan Semua
            </button>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          {/* Deteksi Radius */}
          <div>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Radar size={16} /> Deteksi Radius
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={isRadiusActive} 
                onChange={handleToggleRadius} 
              />
              <span style={{ width: 12, height: 12, background: isRadiusActive ? '#22c55e' : '#e5e7eb', borderRadius: '50%', border: '2px solid #16a34a' }}></span>
              Aktifkan Radius 5km
            </label>
          </div>
        </div>
      )}

      {/* Koordinat Mouse */}
      <div style={{ 
        position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', 
        background: 'white', padding: '8px 20px', borderRadius: 20, 
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 1000, fontSize: 12, color: '#555',
        display: 'flex', gap: 12
      }}>
        <span>Lat: {mouseCoords.lat.toFixed(4)}°</span>
        <span>|</span>
        <span>Long: {mouseCoords.lng.toFixed(4)}°</span>
      </div>

      {/* Banner mode radius */}
      {isRadiusActive && (
        <div style={{
          position: 'absolute',
          top: 10,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000,
          background: '#16a34a',
          color: 'white',
          padding: '8px 16px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 600,
          boxShadow: '0 4px 12px rgba(22,163,74,0.4)',
        }}>
          🎯 Klik pada peta untuk memilih titik pusat radius 5km
        </div>
      )}
    </div>
  )
}