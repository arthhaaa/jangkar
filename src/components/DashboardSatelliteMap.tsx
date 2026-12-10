'use client'

import { useEffect, useState } from 'react'
import { GeoJSON, MapContainer, ScaleControl, TileLayer, useMap } from 'react-leaflet'
import type { GeoJsonObject } from 'geojson'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

function FitJemberBounds({ boundary }: { boundary: GeoJsonObject | null }) {
  const map = useMap()

  useEffect(() => {
    if (!boundary) return
    const bounds = L.geoJSON(boundary).getBounds()
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [20, 20], maxZoom: 10, animate: false })
  }, [boundary, map])

  return null
}

export default function DashboardSatelliteMap() {
  const [boundary, setBoundary] = useState<GeoJsonObject | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/peta/poligon-kecamatan', { cache: 'force-cache' })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => {
        if (!active || !payload) return
        const data = payload.data ?? payload
        if (data?.type === 'FeatureCollection') setBoundary(data as GeoJsonObject)
        else if (Array.isArray(data)) setBoundary({ type: 'FeatureCollection', features: data } as GeoJsonObject)
      })
      .catch(() => undefined)

    return () => { active = false }
  }, [])

  return (
    <div aria-label="Peta satelit Kabupaten Jember, Jawa Timur" style={{ position: 'relative', width: '100%', height: '100%', minHeight: 280, overflow: 'hidden', background: '#dce8dd' }}>
      <MapContainer
        center={[-8.1724, 113.7008]}
        zoom={9}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        zoomControl={false}
        style={{ width: '100%', height: '100%', minHeight: 280, zIndex: 1 }}
      >
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution="Tiles &copy; Esri"
        />
        {boundary && <>
          <GeoJSON
            data={boundary}
            style={{ color: '#fff', weight: 3, opacity: 0.95, fillColor: '#f59e0b', fillOpacity: 0.08 }}
            onEachFeature={(feature, layer) => {
              const name = String(feature.properties?.nama_kecamatan ?? feature.properties?.kecamatan ?? '').trim()
              if (name) layer.bindTooltip(name, {
                permanent: true,
                direction: 'center',
                className: 'dashboard-kecamatan-label',
                opacity: 1,
              })
            }}
          />
          <GeoJSON data={boundary} style={{ color: '#b91c1c', weight: 1.2, opacity: 0.95, fillOpacity: 0 }} />
          <FitJemberBounds boundary={boundary} />
        </>}
        <ScaleControl position="bottomleft" />
      </MapContainer>

      <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 500, padding: '10px 13px', border: '1px solid rgba(255,255,255,.55)', borderRadius: 12, background: 'rgba(15,23,42,.78)', color: '#fff', boxShadow: '0 5px 18px rgba(15,23,42,.22)', backdropFilter: 'blur(8px)' }}>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '.14em', opacity: .82 }}>JAWA TIMUR</div>
        <div style={{ marginTop: 2, fontSize: 17, lineHeight: 1.1, fontWeight: 800 }}>Kabupaten Jember</div>
        <div style={{ marginTop: 4, fontSize: 10, opacity: .88 }}>Citra satelit · Batas wilayah</div>
      </div>

      <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(15,23,42,.12), transparent 28%, transparent 72%, rgba(15,23,42,.18))' }} />
      <style>{`.dashboard-kecamatan-label{padding:2px 5px!important;border:1px solid rgba(255,255,255,.88)!important;border-radius:5px!important;background:rgba(15,23,42,.68)!important;color:#fff!important;font:700 9px/1.2 Arial,sans-serif!important;letter-spacing:.01em;white-space:nowrap;box-shadow:0 1px 5px rgba(0,0,0,.35)!important}.dashboard-kecamatan-label:before{display:none!important}`}</style>
    </div>
  )
}
