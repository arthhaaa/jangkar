'use client'

import { useState, useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, GeoJSON, Marker, useMap, ScaleControl, Popup, Pane, useMapEvents, Circle } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import * as turf from '@turf/turf' // ✅ IMPORT TURF UNTUK DISSOLVE
import { Layers, Plus, Minus, Home, Crosshair, Map as MapIcon, Radar, AlertTriangle, Zap, Droplets } from 'lucide-react'

// ==========================================
// 1. KONFIGURASI ICON KUSTOM & DINAMIS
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

const createCustomIcon = (jenis: string, status: string) => {
  let color = '#f59e0b';
  let symbol = '⚠';
  let borderRadius = '4px';
  let rotation = 'rotate(45deg)';
  let innerRotation = 'rotate(-45deg)';
  let anchorSize: [number, number] = [15, 15];

  if (jenis === 'droping' || jenis === 'droping_air') {
    color = '#3b82f6';
    symbol = '💧';
    borderRadius = '50% 50% 50% 0';
    rotation = 'rotate(-45deg)';
    innerRotation = 'rotate(45deg)';
    anchorSize = [15, 30];
  } else if (jenis === 'geolistrik') {
    color = '#10b981';
    symbol = '⚡';
  }

  const s = (status || '').toLowerCase();
  if (s === 'diterima' || s === 'selesai' || s === 'sp03') {
    color = '#16a34a';
  } else if (s === 'ditolak' || s === 'sp04') {
    color = '#1d4ed8';
  }

  return L.divIcon({
    className: 'custom-dynamic-icon',
    html: `<div style="background-color: ${color}; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 4px 6px rgba(0,0,0,0.4); border-radius: ${borderRadius}; transform: ${rotation};">
             <div style="${innerRotation !== 'none' ? `transform: ${innerRotation};` : ''} color: white; font-weight: bold; font-size: 14px;">${symbol}</div>
           </div>`,
    iconSize: [30, 30],
    iconAnchor: anchorSize,
  })
}

const btnStyle: React.CSSProperties = {
  width: 40, height: 40, background: 'white', border: 'none', borderRadius: 8,
  boxShadow: '0 2px 8px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center',
  justifyContent: 'center', cursor: 'pointer', color: '#333', transition: '0.2s'
}

// ==========================================
// 2. KOMPONEN BANTUAN (MAP HOOKS)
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

function InitialMapFly({ geoData }: { geoData: any }) {
  const map = useMap();

  useEffect(() => {
    if (geoData) {
      try {
        const geoJsonLayer = L.geoJSON(geoData);
        const bounds = geoJsonLayer.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [20, 20] });
        }
      } catch (e) {
        map.flyTo([-8.1724, 113.7008], 10.5);
      }
    } else {
      map.flyTo([-8.1724, 113.7008], 10.5, { duration: 1.5 });
    }
  }, [geoData, map]);

  return null;
}

function MapControls({
  showPanel, togglePanel, hideLayerPanel, isRadiusActive, onToggleRadius
}: {
  showPanel: boolean; togglePanel: () => void; hideLayerPanel?: boolean; isRadiusActive: boolean; onToggleRadius: () => void
}) {
  const map = useMap()
  return (
    <div style={{ position: 'absolute', top: 100, right: 20, zIndex: 1000, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {!hideLayerPanel && (
        <button onClick={togglePanel} style={{ ...btnStyle, background: showPanel ? '#c54e0e' : 'white', color: showPanel ? 'white' : '#333' }} title="Tampilkan Layer">
          <Layers size={18} />
        </button>
      )}
      {!hideLayerPanel && (
        <button onClick={onToggleRadius} style={{ ...btnStyle, background: isRadiusActive ? '#16a34a' : 'white', color: isRadiusActive ? 'white' : '#333' }} title={isRadiusActive ? "Matikan Radius 5km" : "Aktifkan Radius 5km"}>
          <Radar size={18} />
        </button>
      )}
      <button onClick={() => map.zoomIn()} style={btnStyle}><Plus size={18} /></button>
      <button onClick={() => map.zoomOut()} style={btnStyle}><Minus size={18} /></button>
      <button onClick={() => map.flyTo([-8.1724, 113.7008], 11, { duration: 1.5 })} style={btnStyle} title="Zoom ke Jember"><Home size={18} /></button>
      <button onClick={() => navigator.geolocation.getCurrentPosition((pos) => map.setView([pos.coords.latitude, pos.coords.longitude], 14))} style={btnStyle}><Crosshair size={18} /></button>
    </div>
  )
}

function MapClickHandler({ onMapClick }: { onMapClick?: (latlng: {lat: number, lng: number}) => void }) {
  useMapEvents({
    click(e) { if (onMapClick) onMapClick(e.latlng) }
  })
  return null
}

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function RadiusMapClickHandler({ onSelect }: { onSelect: (latlng: {lat: number, lng: number}) => void }) {
  useMapEvents({
    click(e) { onSelect(e.latlng) }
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
  role, targetLocation, loading, laporanList = [], onMarkerClick, onMapClick, isModeLapor = false
}: PetaProps) {
  const [geoKecamatan, setGeoKecamatan] = useState<any>(null)
  const [geoDesa, setGeoDesa] = useState<any>(null)

  const [showKabupaten, setShowKabupaten] = useState(true)
  const [showKecamatan, setShowKecamatan] = useState(true)
  const [showDesa, setShowDesa] = useState(false)

  const [mapType, setMapType] = useState<'osm' | 'satelit'>('osm')

  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const [selectedKec, setSelectedKec] = useState<string | null>(null)
  const [mouseCoords, setMouseCoords] = useState({ lat: -8.1724, lng: 113.7008 })

  const [isRadiusActive, setIsRadiusActive] = useState(false)
  const [radiusCenter, setRadiusCenter] = useState<[number, number] | null>(null)
  const [nearbyLaporan, setNearbyLaporan] = useState<any[]>([])

  const [filterJenis, setFilterJenis] = useState({
    kekeringan: true,
    geolistrik: true,
    droping: true,
  })

  const hideLayerPanel = isModeLapor;
  const RADIUS_METERS = 5000

  useEffect(() => {
    if (!hideLayerPanel) {
      fetch('/api/v1/peta/poligon-kecamatan')
        .then(res => {
          if (!res.ok) return { type: 'FeatureCollection', features: [] };
          return res.json();
        })
        .then(json => {
          const raw = json.data || json;
          let geoData = null;
          if (raw && raw.type === 'FeatureCollection') geoData = raw;
          else if (Array.isArray(raw)) geoData = { type: 'FeatureCollection', features: raw };
          setGeoKecamatan(geoData || null);
        })
        .catch(() => setGeoKecamatan(null));

      fetch('/api/v1/peta/poligon-desa')
        .then(res => {
          if (!res.ok) return { type: 'FeatureCollection', features: [] };
          return res.json();
        })
        .then(json => {
          const raw = json.data || json;
          let geoData = null;
          if (raw && raw.type === 'FeatureCollection') geoData = raw;
          else if (Array.isArray(raw)) geoData = { type: 'FeatureCollection', features: raw };
          setGeoDesa(geoData || null);
        })
        .catch(() => setGeoDesa(null));
    }
  }, [hideLayerPanel])

  // ✅ DISSOLVE (MENGGABUNGKAN SEMUA KECAMATAN JADI 1 GARIS LUAR)
  const geoKabupatenOutline = useMemo(() => {
    if (!geoKecamatan?.features?.length) return null;
    try {
      // Menggabungkan semua poligon kecamatan menjadi satu geometri utuh
      const merged = turf.union(turf.featureCollection(geoKecamatan.features));
      if (!merged) return null;
      
      // Kembalikan sebagai FeatureCollection agar dibaca Leaflet
      return {
        type: 'FeatureCollection',
        features: [merged] 
      };
    } catch (error) {
      console.error("Gagal membuat outline kabupaten", error);
      return null;
    }
  }, [geoKecamatan]);


  // ==========================================
  // STYLE LAYER DINAMIS BERDASARKAN PETA DASAR
  // ==========================================
  // OSM: warna lembut agar tidak mengganggu informasi jalan.
  // Satelit: turquoise transparan + garis kuning agar batas wilayah tetap terbaca.
  const isSatellite = mapType === 'satelit'

  const kecBaseStyle = {
    fillColor: isSatellite ? '#14B8A6' : '#FCD34D',
    fillOpacity: isSatellite ? 0.24 : 0.15,
    color: isSatellite ? '#FDE047' : '#B45309',
    weight: isSatellite ? 2 : 1,
    opacity: isSatellite ? 0.95 : 0.6,
    lineCap: 'round' as const,
    lineJoin: 'round' as const,
  }

  const kecActiveStyle = {
    ...kecBaseStyle,
    fillColor: isSatellite ? '#F97316' : '#F59E0B',
    color: isSatellite ? '#FFFFFF' : '#92400E',
    weight: 3,
    opacity: 1,
    fillOpacity: isSatellite ? 0.40 : 0.30,
  }

  const desaStyle = {
    fillColor: 'transparent',
    fillOpacity: 0,
    color: isSatellite ? '#E0F2FE' : '#78716C',
    weight: isSatellite ? 1.2 : 1,
    opacity: isSatellite ? 0.85 : 0.5,
    dashArray: '4 5',
  }

  const centerLat = targetLocation ? targetLocation[0] : -8.1724
  const centerLng = targetLocation ? targetLocation[1] : 113.7008

  const normalizeJenis = (jenis: string | undefined): 'kekeringan' | 'geolistrik' | 'droping' => {
    if (!jenis) return 'kekeringan'
    const j = jenis.toLowerCase()
    if (j === 'droping' || j === 'droping_air' || j === 'dropping') return 'droping'
    if (j === 'geolistrik') return 'geolistrik'
    return 'kekeringan'
  }

  const filteredLaporan = laporanList.filter((laporan) => {
    const jenis = normalizeJenis(laporan.jenis_laporan)
    return filterJenis[jenis]
  })

  const countByJenis = {
    kekeringan: laporanList.filter(l => normalizeJenis(l.jenis_laporan) === 'kekeringan').length,
    geolistrik: laporanList.filter(l => normalizeJenis(l.jenis_laporan) === 'geolistrik').length,
    droping: laporanList.filter(l => normalizeJenis(l.jenis_laporan) === 'droping').length,
  }

  const handleToggleRadius = () => {
    if (isRadiusActive) {
      setIsRadiusActive(false); setRadiusCenter(null); setNearbyLaporan([])
    } else {
      setIsRadiusActive(true); setRadiusCenter(null); setNearbyLaporan([])
    }
  }

  const handleRadiusSelect = (latlng: {lat: number, lng: number}) => {
    if (!isRadiusActive) return
    setRadiusCenter([latlng.lat, latlng.lng])
    const found = filteredLaporan.filter((laporan) => {
      let coords = laporan.koordinat
      if (coords && typeof coords === 'object' && !Array.isArray(coords) && coords.coordinates) coords = coords.coordinates
      if (!Array.isArray(coords) || coords.length < 2) return false
      return getDistance(latlng.lat, latlng.lng, coords[1], coords[0]) <= RADIUS_METERS
    })
    setNearbyLaporan(found)
  }

  useEffect(() => {
    if (isRadiusActive && radiusCenter) {
      const found = filteredLaporan.filter((laporan) => {
        let coords = laporan.koordinat
        if (coords && typeof coords === 'object' && !Array.isArray(coords) && coords.coordinates) coords = coords.coordinates
        if (!Array.isArray(coords) || coords.length < 2) return false
        return getDistance(radiusCenter[0], radiusCenter[1], coords[1], coords[0]) <= RADIUS_METERS
      })
      setNearbyLaporan(found)
    }
  }, [filterJenis, radiusCenter, isRadiusActive])

  const toggleFilter = (jenis: 'kekeringan' | 'geolistrik' | 'droping') => {
    setFilterJenis(prev => ({ ...prev, [jenis]: !prev[jenis] }))
  }

  if (loading) {
    return <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' }}><p>Memuat Peta...</p></div>
  }

  return (
    <div style={{ height: '100%', width: '100%', position: 'relative', overflow: 'hidden' }}>
      
      <style>{`
        .label-kecamatan {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          color: ${isSatellite ? '#FFFFFF' : '#451A03'} !important;
          font-weight: 800 !important;
          font-size: 12px !important;
          text-shadow: ${isSatellite
            ? '1px 1px 3px #000000, -1px -1px 3px #000000'
            : '0 0 4px #FFFFFF, 0 0 4px #FFFFFF'} !important;
          text-align: center;
        }
        .label-desa {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          color: ${isSatellite ? '#FFFFFF' : '#7F1D1D'} !important;
          font-weight: 600 !important;
          font-size: 10px !important;
          text-shadow: ${isSatellite
            ? '1px 1px 3px #000000, -1px -1px 3px #000000'
            : '0 0 3px #FFFFFF'} !important;
        }
        @keyframes pulse { 0% { transform: scale(1); opacity: 0.6; } 50% { transform: scale(1.05); opacity: 0.3; } 100% { transform: scale(1); opacity: 0.6; } }
        .radius-pulse { animation: pulse 2s ease-in-out infinite; transform-origin: center; }
        .filter-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 8px; cursor: pointer; transition: background 0.15s; user-select: none; }
        .filter-row:hover { background: #f9fafb; }
        .filter-row.active { background: #f0fdf4; }
      `}</style>

      <MapContainer
        key={mapType} 
        center={[centerLat, centerLng]} 
        zoom={11} 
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
        <InitialMapFly geoData={geoKecamatan} /> 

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
            {/* Layer desa berada di bawah batas kecamatan. */}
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

            {/* Batas kabupaten digambar paling atas dari poligon wilayah.
                Dua garis menghasilkan efek outline agar kontras di OSM maupun satelit. */}
            <Pane name="kabupaten-pane" style={{ zIndex: 420 }}>
              {showKabupaten && geoKabupatenOutline && (
                <>
                  <GeoJSON
                    data={geoKabupatenOutline}
                    style={{
                      color: '#FFFFFF',
                      weight: isSatellite ? 7 : 6,
                      opacity: 0.95,
                      fillOpacity: 0,
                    }}
                  />
                  <GeoJSON
                    data={geoKabupatenOutline}
                    style={{
                      color: isSatellite ? '#FF8A24' : '#292524',
                      weight: 3,
                      opacity: 1,
                      fillOpacity: 0,
                      dashArray: isSatellite ? undefined : '10 8',
                    }}
                  />
                </>
              )}
            </Pane>
          </>
        )}

        {isRadiusActive && radiusCenter && (
          <Pane name="radius-pane" style={{ zIndex: 450 }}>
            <Circle center={radiusCenter} radius={RADIUS_METERS} pathOptions={{ color: '#16a34a', fillColor: '#22c55e', fillOpacity: 0.15, weight: 2, dashArray: '8 6' }} />
            <Circle center={radiusCenter} radius={RADIUS_METERS} pathOptions={{ color: '#16a34a', fillColor: '#22c55e', fillOpacity: 0.05, weight: 1 }} />
            <Marker position={radiusCenter} icon={L.divIcon({ className: 'radius-center', html: `<div style="background:#16a34a;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] })} />
          </Pane>
        )}

        <Pane name="laporan-pane" style={{ zIndex: 500 }}>
          {filteredLaporan.map((laporan, index) => {
            let coords = laporan.koordinat;
            if (coords && typeof coords === 'object' && !Array.isArray(coords) && coords.coordinates) coords = coords.coordinates;
            if (!Array.isArray(coords) || coords.length < 2) return null;

            const lat = coords[1]; 
            const lng = coords[0]; 
            if (isNaN(lat) || isNaN(lng)) return null;

            const isInsideRadius = radiusCenter ? getDistance(radiusCenter[0], radiusCenter[1], lat, lng) <= RADIUS_METERS : false;
            const statusLaporan = laporan.status_efektif || laporan.status_pengaduan || '';

            return (
              <Marker
                key={laporan.id || index}
                position={[lat, lng]}
                icon={createCustomIcon(laporan.jenis_laporan, statusLaporan)} 
                eventHandlers={{ click: () => { if (onMarkerClick) onMarkerClick(laporan); } }}
              >
                {!isModeLapor && (
                  <Popup>
                    <div style={{ fontFamily: 'sans-serif', fontSize: '12px' }}>
                      <b>{laporan.id}</b><br/>
                      {laporan.nama_pelapor || laporan.namaPelapor || "Tanpa Nama"}<br/>
                      
                      {statusLaporan && (
                        <div style={{ marginTop: 4, padding: '2px 6px', background: '#eee', borderRadius: 4, display: 'inline-block', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' }}>
                          {statusLaporan}
                        </div>
                      )}
                      
                      <div style={{ marginTop: 6 }}>
                        {isInsideRadius && <span style={{ color: '#16a34a', fontWeight: 600, display: 'block' }}>✓ Dalam radius 5km</span>}
                        {!isInsideRadius && radiusCenter && <span style={{ color: '#9ca3af', display: 'block' }}>Di luar radius</span>}
                        {!radiusCenter && <i style={{ display: 'block' }}>Klik untuk melihat detail</i>}
                      </div>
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
                  <strong style={{ color: '#b91c1c', fontSize: '14px' }}>{role === 'petugas' ? 'Lokasi Tugas Anda' : 'Lokasi Laporan'}</strong>
                </div>
              </Popup>
            </Marker>
          )}
        </Pane>

        <ScaleControl position="bottomleft" />
        <MapControls 
          showPanel={isPanelOpen} togglePanel={() => setIsPanelOpen(!isPanelOpen)} hideLayerPanel={hideLayerPanel} isRadiusActive={isRadiusActive} onToggleRadius={handleToggleRadius}
        />
      </MapContainer>

      {/* ✅ Info Panel Radius */}
      {isRadiusActive && (
        <div style={{ position: 'absolute', top: 100, left: 20, zIndex: 1000, background: 'white', borderRadius: 10, padding: '14px 18px', boxShadow: '0 4px 15px rgba(0,0,0,0.15)', fontSize: 13, minWidth: 200, borderLeft: '4px solid #16a34a' }}>
          <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Radar size={16} color="#16a34a" /> Radius 5km
          </div>
          {!radiusCenter ? (
            <p style={{ margin: 0, color: '#666', fontSize: 12 }}>Klik pada peta untuk memilih titik pusat pencarian.</p>
          ) : (
            <>
              <p style={{ margin: '0 0 8px', color: '#666', fontSize: 12 }}>Pusat: {radiusCenter[0].toFixed(4)}, {radiusCenter[1].toFixed(4)}</p>
              <div style={{ background: nearbyLaporan.length > 0 ? '#dcfce7' : '#fef3c7', color: nearbyLaporan.length > 0 ? '#166534' : '#92400e', padding: '8px 12px', borderRadius: 6, fontWeight: 600, fontSize: 13, marginBottom: 8 }}>
                {nearbyLaporan.length > 0 ? `📍 ${nearbyLaporan.length} laporan ditemukan` : '⚠️ Tidak ada laporan dalam radius 5km'}
              </div>
              {nearbyLaporan.length > 0 && (
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {nearbyLaporan.map((l, i) => {
                    let c = l.koordinat
                    if (c && typeof c === 'object' && !Array.isArray(c) && c.coordinates) c = c.coordinates
                    const lat = c[1], lng = c[0]
                    const dist = getDistance(radiusCenter[0], radiusCenter[1], lat, lng)
                    return (
                      <div key={l.id || i} style={{ padding: '6px 8px', borderBottom: '1px solid #f0f0f0', fontSize: 11, cursor: 'pointer' }}>
                        <div style={{ fontWeight: 600, color: '#333' }}>{l.jenis_laporan || 'kekeringan'} - {(dist / 1000).toFixed(2)} km</div>
                        <div style={{ color: '#888', fontSize: 10 }}>{l.nama_pelapor || l.namaPelapor || 'Tanpa Nama'}</div>
                      </div>
                    )
                  })}
                </div>
              )}
              <button onClick={() => { setRadiusCenter(null); setNearbyLaporan([]); }} style={{ marginTop: 8, width: '100%', padding: '6px', background: '#f3f4f6', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11, color: '#666' }}>
                Reset Titik Pusat
              </button>
            </>
          )}
          <button onClick={handleToggleRadius} style={{ marginTop: 6, width: '100%', padding: '6px', background: '#dc2626', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11, color: 'white', fontWeight: 600 }}>
            Matikan Radius
          </button>
        </div>
      )}

      {/* ✅ Panel Layer dengan Filter Jenis Laporan */}
      {!hideLayerPanel && isPanelOpen && (
        <div style={{ position: 'absolute', top: 148, right: 20, zIndex: 1000, background: 'white', borderRadius: 10, padding: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.15)', fontSize: 13, width: 240, maxHeight: 'calc(100vh - 200px)', overflowY: 'auto', animation: 'fadeIn 0.2s ease-in-out' }}>
          {/* Peta Dasar */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}><MapIcon size={16} /> Peta Dasar</div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}><input type="radio" name="mapType" checked={mapType === 'osm'} onChange={() => setMapType('osm')} />Jalan Raya (OSM)</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}><input type="radio" name="mapType" checked={mapType === 'satelit'} onChange={() => setMapType('satelit')} />Citra Satelit</label>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          {/* Layer Wilayah */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#000000', display: 'flex', alignItems: 'center', gap: 6 }}><Layers size={16} /> Layer Wilayah</div>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, cursor: 'pointer', borderBottom: '1px dashed #eee', paddingBottom: 8 }}>
              <input type="checkbox" checked={showKabupaten} onChange={() => setShowKabupaten(!showKabupaten)} />
              {/* Legenda garis kabupaten */}
              <span style={{ width: 20, height: 0, borderBottom: `3px solid ${isSatellite ? '#FF8A24' : '#292524'}`, display: 'inline-block', boxShadow: '0 1px 0 #fff' }}></span>
              <span style={{ fontWeight: 600 }}>Garis Batas Kabupaten</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={showKecamatan} onChange={() => setShowKecamatan(!showKecamatan)} />
              <span style={{ width: 12, height: 12, background: isSatellite ? 'rgba(20,184,166,0.65)' : '#FCD34D', borderRadius: 2, border: `1.5px solid ${isSatellite ? '#FDE047' : '#B45309'}` }}></span>
              Batas Kecamatan
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={showDesa} onChange={() => setShowDesa(!showDesa)} />
              <span style={{ width: 12, height: 12, borderBottom: `2px dashed ${isSatellite ? '#E0F2FE' : '#78716C'}`, borderRadius: 0 }}></span>
              Batas Desa
            </label>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          {/* Filter Jenis Pelaporan */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}><AlertTriangle size={16} /> Jenis Pelaporan</div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>Pilih jenis laporan yang ditampilkan</div>

            {/* Kekeringan */}
            <div className={`filter-row ${filterJenis.kekeringan ? 'active' : ''}`} onClick={() => toggleFilter('kekeringan')}>
              <input type="checkbox" checked={filterJenis.kekeringan} onChange={() => toggleFilter('kekeringan')} onClick={(e) => e.stopPropagation()} style={{ cursor: 'pointer' }} />
              <div style={{ width: 24, height: 24, background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid white', borderRadius: 4, transform: 'rotate(45deg)', boxShadow: '0 1px 3px rgba(0,0,0,0.3)', flexShrink: 0 }}>
                <div style={{ transform: 'rotate(-45deg)', color: 'white', fontWeight: 'bold', fontSize: 12 }}>⚠</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: filterJenis.kekeringan ? '#111' : '#9ca3af' }}>Kekeringan</div>
                <div style={{ fontSize: 10, color: '#888' }}>{countByJenis.kekeringan} laporan</div>
              </div>
            </div>

            {/* Geolistrik */}
            <div className={`filter-row ${filterJenis.geolistrik ? 'active' : ''}`} onClick={() => toggleFilter('geolistrik')}>
              <input type="checkbox" checked={filterJenis.geolistrik} onChange={() => toggleFilter('geolistrik')} onClick={(e) => e.stopPropagation()} style={{ cursor: 'pointer' }} />
              <div style={{ width: 24, height: 24, background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid white', borderRadius: 4, transform: 'rotate(45deg)', boxShadow: '0 1px 3px rgba(0,0,0,0.3)', flexShrink: 0 }}>
                <div style={{ transform: 'rotate(-45deg)', color: 'white', fontWeight: 'bold', fontSize: 12 }}>⚡</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: filterJenis.geolistrik ? '#111' : '#9ca3af' }}>Geolistrik</div>
                <div style={{ fontSize: 10, color: '#888' }}>{countByJenis.geolistrik} laporan</div>
              </div>
            </div>

            {/* Dropping */}
            <div className={`filter-row ${filterJenis.droping ? 'active' : ''}`} onClick={() => toggleFilter('droping')}>
              <input type="checkbox" checked={filterJenis.droping} onChange={() => toggleFilter('droping')} onClick={(e) => e.stopPropagation()} style={{ cursor: 'pointer' }} />
              <div style={{ width: 24, height: 24, background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid white', borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', boxShadow: '0 1px 3px rgba(0,0,0,0.3)', flexShrink: 0 }}>
                <div style={{ transform: 'rotate(45deg)', color: 'white', fontWeight: 'bold', fontSize: 10 }}>💧</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, color: filterJenis.droping ? '#111' : '#9ca3af' }}>Dropping Air</div>
                <div style={{ fontSize: 10, color: '#888' }}>{countByJenis.droping} laporan</div>
              </div>
            </div>

            <button onClick={() => setFilterJenis({ kekeringan: true, geolistrik: true, droping: true })} style={{ marginTop: 8, width: '100%', padding: '6px 10px', background: '#f3f4f6', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11, color: '#374151', fontWeight: 600 }}>
              Tampilkan Semua
            </button>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          {/* Deteksi Radius */}
          <div>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}><Radar size={16} /> Deteksi Radius</div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={isRadiusActive} onChange={handleToggleRadius} />
              <span style={{ width: 12, height: 12, background: isRadiusActive ? '#22c55e' : '#e5e7eb', borderRadius: '50%', border: '2px solid #16a34a' }}></span>
              Aktifkan Radius 5km
            </label>
          </div>
        </div>
      )}

      {/* Koordinat Mouse */}
      <div style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: 'white', padding: '8px 20px', borderRadius: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 1000, fontSize: 12, color: '#555', display: 'flex', gap: 12 }}>
        <span>Lat: {mouseCoords.lat.toFixed(4)}°</span>
        <span>|</span>
        <span>Long: {mouseCoords.lng.toFixed(4)}°</span>
      </div>

      {/* Banner mode radius */}
      {isRadiusActive && (
        <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', zIndex: 1000, background: '#16a34a', color: 'white', padding: '8px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600, boxShadow: '0 4px 12px rgba(22,163,74,0.4)' }}>
          🎯 Klik pada peta untuk memilih titik pusat radius 5km
        </div>
      )}
    </div>
  )
}