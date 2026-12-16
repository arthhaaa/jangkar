'use client'

import { useState, useEffect, useMemo } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { MapContainer, TileLayer, GeoJSON, Marker, ImageOverlay, useMap, ScaleControl, Popup, Pane, useMapEvents, Circle } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import * as turf from '@turf/turf'
import { Layers, Plus, Minus, Home, Crosshair, Map as MapIcon, Radar, AlertTriangle, Zap, Droplets, X, Image as ImageIcon, MapPin, ChevronDown } from 'lucide-react'
import { collectReportPhotos, deduplicateReportPhotoUrls, deduplicateReportPhotoUrlsByContent, resolveReportPhotoUrl } from '@/lib/report-photos'
import { getReportStatusLabel } from '@/lib/report-status-label'
import type { ApiRecord } from '@/lib/report-rows'
import { hasSurveyResult } from '@/lib/has-survey-result'

// ==========================================
// 1. KONFIGURASI ICON KUSTOM & DINAMIS
// ==========================================
const surveyIcon = L.divIcon({
  className: 'custom-survey-icon',
  html: `<div style="background-color: #b91c1c; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
           <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
         </div>`,
  iconSize: [40, 40], iconAnchor: [20, 40],
})

const createCustomIcon = (jenis: string, status: string) => {
  let color = '#eab308';
  let symbol = '⚠';
  let borderRadius = '4px';
  let rotation = 'rotate(45deg)';
  let innerRotation = 'rotate(-45deg)';
  let anchorSize: [number, number] = [15, 15];

  if (jenis === 'droping' || jenis === 'droping_air') {
    symbol = '💧';
    borderRadius = '50% 50% 50% 0';
    rotation = 'rotate(-45deg)';
    innerRotation = 'rotate(45deg)';
    anchorSize = [15, 30];
  } else if (jenis === 'geolistrik') {
    symbol = '⚡';
  }

  const s = (status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['diterima', 'disetujui', 'selesai', 'sp03', 'approved'].includes(s)) {
    color = '#22c55e';
  } 
  else if (s === 'ditolak' || s === 'rejected' || s === 'sp04') {
    color = '#ef4444';
  } else {
    color = '#eab308';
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

type IndicatorKey = 'kekeringan' | 'droping' | 'mataAir' | 'embung';
type ReportRecord = ApiRecord & {
  feedback?: ReportRecord;
  feedback_terakhir?: ReportRecord;
  feedbacks?: ReportRecord[];
  latest_feedback?: ReportRecord;
  jenis_laporan?: string;
  status?: string;
  status_efektif?: string;
  status_laporan?: string;
  status_pengaduan?: string;
  created_at?: string | number;
  tanggal?: string | number;
  tanggal_pelaporan?: string | number;
  waktu_penginputan?: string | number;
  tanggal_pengajuan?: string | number;
  id?: string | number;
  id_laporan?: string | number;
  alamat_lokasi?: string;
  desa?: string | ApiRecord;
  kecamatan?: string | ApiRecord;
  nomor_tiket?: string | number;
  no_tiket?: string | number;
  nama_desa?: string;
  volume_air?: number | string;
  nama_pelapor?: string;
  namaPelapor?: string;
  jenis_pelapor?: string;
  sumber_pelapor?: string;
  sumber_laporan?: string;
  kategori_geolistrik?: string;
  survei_terpilih?: ReportRecord;
  surveis?: ReportRecord[];
  dokumentasi_survei_url?: string;
  dokumentasi_url?: string;
  foto_scan?: string;
  hasil_geolistrik?: string;
  penjelasan_hasil_geolistrik?: string;
  catatan_hasil_survei?: string;
  deskripsi?: string;
  keterangan?: string;
  catatan_hasil?: string;
  hasil_survei?: string;
  rekomendasi?: string;
  kondisi_survei?: string;
  tanggal_survei?: string;
  pesan_feedback?: string;
  is_tugas_petugas?: boolean;
  koordinat?: unknown;
  alamat?: string;
  uraian?: string;
};

function getCoordinates(value: unknown): number[] | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    value = (value as ApiRecord).coordinates;
  }
  if (!Array.isArray(value) || value.length < 2) return null;
  const coordinates = value.map(Number);
  return coordinates.every(Number.isFinite) ? coordinates : null;
}
interface PotensiKekeringanLegendaItem {
  kelas: number;
  label: string;
  min: number;
  max: number;
  rentang_teks: string;
  warna: string;
  jumlah_piksel: number;
  persentase: number;
}
interface PotensiKekeringanLayer {
  kode: string;
  nama_layer: string;
  metode_klasifikasi: string;
  tahun?: number;
  bounds: [[number, number], [number, number]];
  image_url: string;
  legenda: PotensiKekeringanLegendaItem[];
}
const indicatorMeta: Record<IndicatorKey, { label: string; color: string }> = {
  kekeringan: { label: 'Sebaran Kekeringan', color: '#ea580c' },
  droping: { label: 'Sebaran Dropping Air', color: '#2563eb' },
  mataAir: { label: 'Sebaran Mata Air', color: '#0891b2' },
  embung: { label: 'Sebaran Embung', color: '#7c3aed' },
};

const plainText = (value: unknown): string => {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (typeof value === 'object') {
    const record = value as ApiRecord;
    return String(record.nama_desa ?? record.nama_kecamatan ?? record.nama ?? record.label ?? '');
  }
  return '';
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char] || char));

const getReportPhotoUrls = (report: ReportRecord): string[] => {
  return [...new Set(collectReportPhotos(report).map((path) => resolveReportPhotoUrl(path)).filter(Boolean))];
};

const getReportYear = (report: ReportRecord): number | null => {
  const value = report?.created_at ?? report?.tanggal_pelaporan ?? report?.waktu_penginputan ?? report?.tanggal_pengajuan ?? report?.tanggal;
  const match = String(value ?? '').match(/(?:19|20)\d{2}/);
  return match ? Number(match[0]) : null;
};

const getReportStatusValue = (report: ReportRecord): string => {
  const feedbacks = Array.isArray(report?.feedbacks) ? report.feedbacks : [];
  const latestFeedback = report?.feedback_terakhir ?? report?.latest_feedback ?? report?.feedback ?? feedbacks[0];
  const normalize = (status: unknown) => String(status ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  const directStatus = normalize(report?.status_laporan || report?.status_pengaduan || report?.status_efektif || report?.status);
  const feedbackStatus = normalize(latestFeedback?.status_efektif || latestFeedback?.status_laporan || latestFeedback?.status_pengaduan || latestFeedback?.status);
  const feedbackType = normalize(latestFeedback?.jenis_feedback || latestFeedback?.feedback_type);
  const feedbackStage = normalize(latestFeedback?.tahap_feedback || latestFeedback?.tahap);

  // Status survei lebih baru daripada persetujuan awal yang membuat penugasan.
  if (directStatus === 'dalam_survei') return directStatus;
  if (feedbackType === 'diterima' && feedbackStage === 'screening_awal') return 'diterima_awal';
  if (feedbackType === 'diterima' && feedbackStage === 'keputusan_akhir') return feedbackStatus || 'diterima';
  if (feedbackStatus) return feedbackStatus;
  if (feedbackType) return feedbackType;
  return directStatus;
};

const getTaskMarkerStatus = (report: ReportRecord): string => {
  const status = getReportStatusValue(report);
  if (!report.is_tugas_petugas || isRejectedReport(report)) return status;

  if (!hasSurveyResult(report)) return 'diterima_awal';

  return ['diterima', 'disetujui', 'approved', 'sp03', 'selesai'].includes(status) ? status : 'dalam_survei';
};

const isRejectedReport = (report: ReportRecord): boolean => {
  const status = getReportStatusValue(report);
  return status.includes('tolak') || status === 'rejected' || status === 'sp04';
};

function indicatorPointToLayer(key: IndicatorKey, _feature: GeoJSON.Feature, latlng: L.LatLng) {
  const color = indicatorMeta[key].color;
  return L.circleMarker(latlng, {
    radius: key === 'kekeringan' || key === 'droping' ? 10 : 8,
    color,
    weight: 2,
    opacity: 0.9,
    fillColor: color,
    fillOpacity: 0.2,
  });
}

function bindIndicatorPopup(key: IndicatorKey, feature: GeoJSON.Feature, layer: L.Layer) {
  const properties = (feature.properties ?? {}) as ApiRecord;
  const title = plainText(properties.nama_embung || properties.nama_mata_air || properties.nama_lokasi || properties.nama || properties.jenis) || indicatorMeta[key].label;
  const details = [
    ['Desa', plainText(properties.desa || properties.nama_desa)],
    ['Kecamatan', plainText(properties.kecamatan || properties.nama_kecamatan)],
    ['Status', plainText(properties.status || properties.kondisi || properties.kategori)],
    ['Nilai indikator', plainText(properties.indeks_kekeringan || properties.nilai_indeks || properties.nilai)],
    ['Debit', plainText(properties.debit || properties.debit_air)],
    ['Kapasitas', plainText(properties.kapasitas || properties.volume)],
  ].filter(([, value]) => Boolean(value));
  const html = `<div style="font-family:sans-serif;min-width:170px"><strong style="color:${indicatorMeta[key].color}">${escapeHtml(title)}</strong>${details.map(([label, value]) => `<div style="margin-top:5px;color:#475569"><b>${escapeHtml(label)}</b>: ${escapeHtml(value)}</div>`).join('')}</div>`;
  if (layer instanceof L.Layer) layer.bindPopup(html);
}

const btnStyle: React.CSSProperties = {
  width: 40, height: 40, background: 'white', border: 'none', borderRadius: 8,
  boxShadow: '0 2px 8px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center',
  justifyContent: 'center', cursor: 'pointer', color: '#333', transition: '0.2s'
}

// ==========================================
// 2. KOMPONEN BANTUAN (MAP HOOKS)
// ==========================================
function MouseTracker({ onChange }: { onChange: (coords: {lat: number, lng: number}) => void }) {
  useMapEvents({
    mousemove(e) { onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) }
  })
  return null
}

function FlyToLocation({ targetLocation }: { targetLocation?: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (targetLocation && !isNaN(targetLocation[0]) && !isNaN(targetLocation[1])) {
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

function InitialMapFly({ geoData }: { geoData: GeoJSON.FeatureCollection | null }) {
  const map = useMap();

  useEffect(() => {
    if (geoData && geoData.features && geoData.features.length > 0) {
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
        <button onClick={onToggleRadius} style={{ ...btnStyle, background: isRadiusActive ? '#16a34a' : 'white', color: isRadiusActive ? 'white' : '#333' }} title={isRadiusActive ? "Matikan Spasial Analisis" : "Aktifkan Spasial Analisis"}>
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
  showTargetMarker?: boolean;
  loading?: boolean;
  laporanList?: ReportRecord[];
  onMarkerClick?: (laporan: ReportRecord) => void;
  onMapClick?: (latlng: {lat: number, lng: number}) => void;
  isModeLapor?: boolean;
}

export default function PetaInteraktif({
  role, targetLocation, showTargetMarker = true, loading, laporanList = [], onMarkerClick, onMapClick, isModeLapor = false
}: PetaProps) {
  const router = useRouter()
  const pathname = usePathname()
  const initialLayer = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('layer')
  const isPotensiRoute = pathname.endsWith('/potensi-kekeringan')
  const isKnownLayer = ['batas_wilayah', 'embung', 'kekeringan', 'mataAir', 'droping', 'geolistrik', 'analisis-kekeringan'].includes(initialLayer || '')
  const initialShowPotensi = initialLayer === 'analisis-kekeringan' || (!isKnownLayer && isPotensiRoute)
  const initialShowIndicators: Record<IndicatorKey, boolean> = {
    kekeringan: initialLayer === 'kekeringan',
    droping: initialLayer === 'droping',
    mataAir: initialLayer === 'mataAir',
    embung: initialLayer === 'embung',
  }
  const initialReportFilters = initialLayer === 'kekeringan' || initialLayer === 'geolistrik' || initialLayer === 'droping'
    ? { kekeringan: initialLayer === 'kekeringan', geolistrik: initialLayer === 'geolistrik', droping: initialLayer === 'droping' }
    : isPotensiRoute || isKnownLayer
      ? { kekeringan: false, geolistrik: false, droping: false }
      : { kekeringan: true, geolistrik: false, droping: false }
  const [loginPrompt, setLoginPrompt] = useState<{ path: string; title: string } | null>(null)
  const [checkingFollowupSession, setCheckingFollowupSession] = useState(false)
  const [geoKecamatan, setGeoKecamatan] = useState<GeoJSON.FeatureCollection | null>(null)
  const [geoDesa, setGeoDesa] = useState<GeoJSON.FeatureCollection | null>(null)
  const [indicatorLayers, setIndicatorLayers] = useState<Record<IndicatorKey, GeoJSON.FeatureCollection | null>>({
    kekeringan: null, droping: null, mataAir: null, embung: null,
  })
  const [showIndicators, setShowIndicators] = useState<Record<IndicatorKey, boolean>>(initialShowIndicators)
  const [indicatorUnavailable, setIndicatorUnavailable] = useState<string[]>([])
  const [indicatorsLoaded, setIndicatorsLoaded] = useState(false)

  const [showKabupaten, setShowKabupaten] = useState(true)
  const [showKecamatan, setShowKecamatan] = useState(initialLayer === 'batas_wilayah')
  const [showDesa, setShowDesa] = useState(false)

  const [mapType, setMapType] = useState<'osm' | 'satelit'>('osm')
  const [isPanelOpen, setIsPanelOpen] = useState(true)
  const [isReportLegendExpanded, setIsReportLegendExpanded] = useState(true)
  const [expandedReportLegend, setExpandedReportLegend] = useState<string | null>(null)
  const [showRejectedReports, setShowRejectedReports] = useState(false)
  const [potensiLayer, setPotensiLayer] = useState<PotensiKekeringanLayer | null>(null)
  const [showPotensiKekeringan, setShowPotensiKekeringan] = useState(initialShowPotensi)
  const [isPotensiLegendExpanded, setIsPotensiLegendExpanded] = useState(initialShowPotensi)
  const [isPotensiDetailExpanded, setIsPotensiDetailExpanded] = useState(initialShowPotensi)
  const [potensiOpacity, setPotensiOpacity] = useState(0.72)
  
  const [selectedKec, setSelectedKec] = useState<string | null>(null)
  const [selectedWilayah, setSelectedWilayah] = useState<{ tipe: 'Kecamatan' | 'Desa'; nama: string; luasMeter: number } | null>(null)
  const [mouseCoords, setMouseCoords] = useState({ lat: -8.1724, lng: 113.7008 })
  const [selectedYear, setSelectedYear] = useState<number | 'all' | null>(null)

  const [isRadiusActive, setIsRadiusActive] = useState(false)
  const [radiusCenter, setRadiusCenter] = useState<[number, number] | null>(null)
  const [radiusLocationStatus, setRadiusLocationStatus] = useState<'idle' | 'loading' | 'ready' | 'denied' | 'unavailable'>('idle')
  const [radiusLocationAccuracy, setRadiusLocationAccuracy] = useState<number | null>(null)
  const [showNearbyReportList, setShowNearbyReportList] = useState(false)
  const [radiusKm, setRadiusKm] = useState(5)
  const [analysisFilters, setAnalysisFilters] = useState({ kekeringan: true, geolistrik: true, droping: true })

  const [selectedLaporanState, setSelectedLaporan] = useState<ReportRecord | null>(null)
  const [failedPhotoUrls, setFailedPhotoUrls] = useState<string[]>([])
  const [contentDeduplicatedPhotos, setContentDeduplicatedPhotos] = useState<{ key: string; urls: string[] } | null>(null)
  const selectedLaporan = selectedLaporanState
    ? laporanList.find((report) => String(report.id ?? report.id_laporan) === String(selectedLaporanState.id ?? selectedLaporanState.id_laporan)
      && report.jenis_laporan === selectedLaporanState.jenis_laporan) ?? selectedLaporanState
    : null;

  const handleFollowup = async (path: string, title: string) => {
    if (checkingFollowupSession) return
    setCheckingFollowupSession(true)
    try {
      const response = await fetch('/api/auth/me', { cache: 'no-store' })
      if (response.status === 401) {
        setLoginPrompt({ path, title })
        return
      }
      if (!response.ok) throw new Error('Sesi login belum dapat diperiksa. Silakan coba lagi.')
      const reportId = String(selectedLaporan?.id ?? selectedLaporan?.id_laporan ?? '')
      router.push(`${path}?laporanKekeringanId=${encodeURIComponent(reportId)}`)
    } catch (error) {
      setLoginPrompt({ path, title })
    } finally {
      setCheckingFollowupSession(false)
    }
  }

  const [filterJenis, setFilterJenis] = useState(initialReportFilters)

  const hideLayerPanel = isModeLapor;
  const RADIUS_METERS = radiusKm * 1000

  useEffect(() => {
    if (!hideLayerPanel) {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

      fetch('/api/peta/poligon-kecamatan', { headers }) 
        .then(res => {
          if (!res.ok) {
            console.warn("Gagal load kecamatan, status:", res.status);
            return { type: 'FeatureCollection', features: [] };
          }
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

    }
  }, [hideLayerPanel])

  useEffect(() => {
    if (hideLayerPanel || !showDesa || geoDesa) return
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {}
    fetch('/api/peta/poligon-desa', { headers })
      .then((res) => res.ok ? res.json() : null)
      .then((json) => {
        const raw = json?.data || json
        setGeoDesa(raw?.type === 'FeatureCollection' ? raw : Array.isArray(raw) ? { type: 'FeatureCollection', features: raw } : null)
      })
      .catch(() => setGeoDesa(null))
  }, [hideLayerPanel, showDesa, geoDesa])

  // Muat indikator saat panel dibuka agar jumlah titik langsung terlihat.
  useEffect(() => {
    if (hideLayerPanel || indicatorsLoaded) return;
    fetch('/api/peta/indikator', { cache: 'no-store' })
      .then((res) => { if (!res.ok) throw new Error('Gagal memuat layer indikator'); return res.json() })
      .then((json) => {
        setIndicatorLayers({ kekeringan: json.layers?.kekeringan || null, droping: json.layers?.droping || null, mataAir: json.layers?.mataAir || null, embung: json.layers?.embung || null });
        setIndicatorUnavailable(Array.isArray(json.unavailable) ? json.unavailable : []);
        setIndicatorsLoaded(true);
      })
      .catch(() => {
        setIndicatorUnavailable(['kekeringan', 'droping', 'mataAir', 'embung']);
        setIndicatorsLoaded(true);
      });
  }, [hideLayerPanel, indicatorsLoaded]);

  useEffect(() => {
    if (hideLayerPanel || !showPotensiKekeringan || potensiLayer) return;
    fetch('/api/peta/potensi-kekeringan', { cache: 'no-store' })
      .then((res) => res.ok ? res.json() : null)
      .then((json) => setPotensiLayer(json?.success && json.data?.image_url && Array.isArray(json.data?.bounds) ? json.data : null))
      .catch(() => setPotensiLayer(null));
  }, [hideLayerPanel, showPotensiKekeringan, potensiLayer]);

  const geoKabupatenOutline = useMemo(() => {
    const mergeData = (data: GeoJSON.FeatureCollection | null) => {
      if (!data?.features?.length) return null;
      try {
        const validFeatures = data.features.filter((feature) => feature.geometry?.type === 'Polygon' || feature.geometry?.type === 'MultiPolygon') as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>[];
        if (!validFeatures.length) return null;
        const merged = turf.union(turf.featureCollection(validFeatures));
        return merged ? { type: 'FeatureCollection' as const, features: [merged] } : null;
      } catch (error) {
        console.error('Gagal menggabungkan batas wilayah:', error);
        return null;
      }
    };
    return mergeData(geoKecamatan) || mergeData(geoDesa) || null;
  }, [geoKecamatan, geoDesa]);

  const isSatellite = mapType === 'satelit'

  const kecBaseStyle = {
    fillColor: isSatellite ? '#0EA5E9' : '#F59E0B',
    fillOpacity: isSatellite ? 0.20 : 0.25,
    color: isSatellite ? '#7DD3FC' : '#B45309',
    weight: isSatellite ? 2 : 1.5,
    opacity: 0.9,
    lineCap: 'round' as const,
    lineJoin: 'round' as const,
  }

  const kecActiveStyle = {
    ...kecBaseStyle,
    fillColor: isSatellite ? '#F97316' : '#EA580C',
    color: isSatellite ? '#FFFFFF' : '#7C2D12',
    weight: 3,
    opacity: 1,
    fillOpacity: isSatellite ? 0.40 : 0.45,
  }

  const desaStyle = {
    fillColor: 'transparent',
    fillOpacity: 0,
    color: isSatellite ? '#38BDF8' : '#57534E',
    weight: isSatellite ? 2 : 1.5,
    opacity: 1,
    dashArray: '8, 6',
    lineCap: 'round' as const,
  }

  const centerLat = targetLocation ? targetLocation[0] : -8.1724
  const centerLng = targetLocation ? targetLocation[1] : 113.7008

  // ✅ FUNGSI BARU: Deteksi cerdas untuk semua kemungkinan nama properti dari API
  const getJenisLaporan = (laporan: ReportRecord): 'kekeringan' | 'geolistrik' | 'droping' => {
    const raw = [laporan.jenis_laporan, laporan.titik_laporan, laporan.jenis, laporan.tipe, laporan.kategori, laporan.jenis_pengajuan]
      .filter((value) => typeof value === 'string' && value.trim())
      .join(' ').toLowerCase().trim();

    if (raw.includes('geo') || raw.includes('listrik')) return 'geolistrik';
    if (raw.includes('drop')) return 'droping';
    if (raw.includes('kering')) return 'kekeringan';
    // Data lama dari layer laporan kekeringan kadang belum memiliki properti jenis.
    return 'kekeringan';
  }
  const getJenisLaporanLabel = (laporan: ReportRecord) => {
    const labels = {
      kekeringan: 'Kekeringan',
      geolistrik: 'Geolistrik',
      droping: 'Dropping Air',
    };
    return labels[getJenisLaporan(laporan)];
  }

  const safeLaporanList = Array.isArray(laporanList) ? laporanList : [];

  const availableYears = useMemo(() => Array.from(new Set(
    safeLaporanList.map(getReportYear).filter((year): year is number => year !== null),
  )).sort((a, b) => a - b), [safeLaporanList]);
  const latestYear = availableYears[availableYears.length - 1];
  const activeYear = selectedYear !== null && (selectedYear === 'all' || availableYears.includes(selectedYear))
    ? selectedYear
    : latestYear ?? 'all';
  const yearFilteredLaporan = useMemo(() => activeYear === 'all'
    ? safeLaporanList
    : safeLaporanList.filter((report) => {
      const year = getReportYear(report);
      return year === activeYear || year === null;
    }), [safeLaporanList, activeYear]);

  const nearbyLaporan = useMemo(() => {
    if (!isRadiusActive || !radiusCenter) return [];
    return yearFilteredLaporan.filter((report) => {
      if (!analysisFilters[getJenisLaporan(report)]) return false;
      const coordinates = getCoordinates(report.koordinat);
      return coordinates !== null
        && getDistance(radiusCenter[0], radiusCenter[1], coordinates[1], coordinates[0]) <= RADIUS_METERS;
    });
  }, [analysisFilters, radiusCenter, isRadiusActive, yearFilteredLaporan, RADIUS_METERS]);

  // ✅ FILTER MENGGUNAKAN FUNGSI BARU
  const filteredLaporan = useMemo(() => {
    return yearFilteredLaporan.filter((laporan) => {
      const jenis = getJenisLaporan(laporan);
      return filterJenis[jenis] && (showRejectedReports || !isRejectedReport(laporan));
    })
  }, [yearFilteredLaporan, filterJenis, showRejectedReports])

  const laporanMarkerGroups = useMemo(() => {
    const groups = new Map<string, ReportRecord[]>();
    filteredLaporan.forEach((report) => {
      const coords = getCoordinates(report.koordinat);
      if (!coords) return;
      const key = `${coords[1].toFixed(5)},${coords[0].toFixed(5)}`;
      groups.set(key, [...(groups.get(key) || []), report]);
    });
    return Array.from(groups, ([key, reports]) => ({ key, reports }));
  }, [filteredLaporan]);

  // ✅ HITUNG JUMLAH MENGGUNAKAN FUNGSI BARU
  const countByJenis = {
    kekeringan: yearFilteredLaporan.filter(l => getJenisLaporan(l) === 'kekeringan').length,
    geolistrik: yearFilteredLaporan.filter(l => getJenisLaporan(l) === 'geolistrik').length,
    droping: yearFilteredLaporan.filter(l => getJenisLaporan(l) === 'droping').length,
  }
  const rejectedReportCount = yearFilteredLaporan.filter(isRejectedReport).length;

  const indicatorCounts = Object.fromEntries(
    (Object.keys(indicatorMeta) as IndicatorKey[]).map((key) => [
      key,
      Array.isArray(indicatorLayers[key]?.features) ? indicatorLayers[key].features.length : 0,
    ]),
  ) as Record<IndicatorKey, number>;

  const radiusReportCounts = useMemo(() => {
    const counts = { kekeringan: 0, droping: 0, geolistrik: 0 };
    if (!radiusCenter) return counts;
    yearFilteredLaporan.forEach((report) => {
      const coordinates = getCoordinates(report.koordinat);
      if (!coordinates) return;
      const distance = getDistance(radiusCenter[0], radiusCenter[1], coordinates[1], coordinates[0]);
      if (distance <= RADIUS_METERS && analysisFilters[getJenisLaporan(report)]) counts[getJenisLaporan(report)] += 1;
    });
    return counts;
  }, [yearFilteredLaporan, radiusCenter, radiusKm, analysisFilters]);

  const radiusIndicatorCounts = useMemo(() => {
    const summary = Object.fromEntries((Object.keys(indicatorMeta) as IndicatorKey[]).map((key) => [key, { count: 0, nearestKm: null as number | null }])) as Record<IndicatorKey, { count: number; nearestKm: number | null }>;
    if (!radiusCenter) return summary;
    (Object.keys(indicatorMeta) as IndicatorKey[]).forEach((key) => {
      const features = indicatorLayers[key]?.features;
      if (!Array.isArray(features)) return;
      features.forEach((feature) => {
        const coordinates = feature?.geometry?.type === 'Point' ? feature.geometry.coordinates : null;
        if (!Array.isArray(coordinates) || coordinates.length < 2) return;
        const distanceKm = getDistance(radiusCenter[0], radiusCenter[1], Number(coordinates[1]), Number(coordinates[0])) / 1000;
        const current = summary[key];
        if (current.nearestKm == null || distanceKm < current.nearestKm) current.nearestKm = distanceKm;
        if (distanceKm <= radiusKm) current.count += 1;
      });
    });
    return summary;
  }, [indicatorLayers, radiusCenter, radiusKm]);

  const handleToggleRadius = () => {
    if (isRadiusActive) {
      setIsRadiusActive(false); setRadiusCenter(null); setRadiusLocationStatus('idle'); setRadiusLocationAccuracy(null); setShowNearbyReportList(false)
    } else {
      setIsRadiusActive(true)
      setRadiusCenter(null)
      setShowNearbyReportList(false)
      locateRadiusCenter()
    }
  }

  const locateRadiusCenter = () => {
    if (!navigator.geolocation) {
      setRadiusLocationStatus('unavailable')
      return
    }
    setRadiusLocationStatus('loading')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setRadiusCenter([position.coords.latitude, position.coords.longitude])
        setRadiusLocationAccuracy(position.coords.accuracy)
        setRadiusLocationStatus('ready')
      },
      (error) => {
        setRadiusLocationStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    )
  }

  const handleRadiusSelect = (latlng: {lat: number, lng: number}) => {
    if (!isRadiusActive) return
    setRadiusCenter([latlng.lat, latlng.lng])
    setRadiusLocationAccuracy(null)
    setRadiusLocationStatus('ready')
    const found = yearFilteredLaporan.filter((laporan) => {
      if (!analysisFilters[getJenisLaporan(laporan)]) return false;
      const coords = getCoordinates(laporan.koordinat)
      if (!coords) return false
      return getDistance(latlng.lat, latlng.lng, coords[1], coords[0]) <= RADIUS_METERS
    })
  }

  const toggleFilter = (titik: 'kekeringan' | 'geolistrik' | 'droping') => {
    setFilterJenis(prev => ({ ...prev, [titik]: !prev[titik] }))
  }

  const reportLegendItems = [
    { key: 'kekeringan' as const, label: 'Kekeringan', count: countByJenis.kekeringan, Icon: AlertTriangle, shape: '4px', explanation: 'Menandai lokasi warga melaporkan kekeringan.' },
    { key: 'geolistrik' as const, label: 'Geolistrik', count: countByJenis.geolistrik, Icon: Zap, shape: '4px', explanation: 'Menandai lokasi laporan geolistrik yang diajukan warga.' },
    { key: 'droping' as const, label: 'Dropping Air', count: countByJenis.droping, Icon: Droplets, shape: '50% 50% 50% 0', explanation: 'Menandai lokasi permintaan atau penyaluran air bersih.' },
  ];

  const toggleIndicator = (key: IndicatorKey) => {
    setShowIndicators((current) => ({ ...current, [key]: !current[key] }));
  };

  const getStatusInfo = (statusRaw: string) => {
    const s = statusRaw.toLowerCase();
    const color = ['ditolak', 'rejected', 'sp04'].includes(s) ? '#dc2626'
      : ['diterima', 'disetujui', 'selesai', 'sp03', 'approved'].includes(s) ? '#16a34a'
        : '#d97706';
    const isInProgress = ['sp02', 'diproses', 'proses', 'dalam_survei', 'diterima_awal'].includes(s);
    return {
      text: getReportStatusLabel(s),
      color,
      ...(isInProgress ? { background: '#fef3c7', border: '#fcd34d' } : {}),
    };
  };

  const getReportStatus = (report: ReportRecord) => {
    return getReportStatusValue(report);
  };

  const statusLaporanPublik = selectedLaporan ? getReportStatus(selectedLaporan).toLowerCase() : '';
  const isTitikHasilSurveiGeolistrik = selectedLaporan?.kategori_geolistrik === 'titik_mata_air'
    || selectedLaporan?.jenis_laporan === 'survei_geolistrik';
  const geolistrikSurveyResult = selectedLaporan?.survei_terpilih
    ?? (Array.isArray(selectedLaporan?.surveis) ? selectedLaporan.surveis[0] : null)
    ?? selectedLaporan;
  const keteranganFotoGeolistrik = [
    geolistrikSurveyResult?.hasil_geolistrik,
    geolistrikSurveyResult?.penjelasan_hasil_geolistrik,
    geolistrikSurveyResult?.catatan_hasil_survei,
    selectedLaporan?.hasil_geolistrik,
    selectedLaporan?.penjelasan_hasil_geolistrik,
    selectedLaporan?.deskripsi,
    selectedLaporan?.keterangan,
  ].find((value) => typeof value === 'string' && value.trim()) || '';
  const hasGeolistrikSurveyResult = selectedLaporan?.jenis_laporan === 'geolistrik'
    && (isTitikHasilSurveiGeolistrik || Boolean(geolistrikSurveyResult?.catatan_hasil || geolistrikSurveyResult?.dokumentasi_survei_url || geolistrikSurveyResult?.dokumentasi_url));
  const hasilSurveiSudahDisetujui = statusLaporanPublik === 'diterima' || (statusLaporanPublik === 'selesai' && hasGeolistrikSurveyResult);
  const fotoDetailLaporan = selectedLaporan
    ? deduplicateReportPhotoUrls([
      ...getReportPhotoUrls(selectedLaporan),
      ...(hasilSurveiSudahDisetujui && (selectedLaporan.dokumentasi_survei_url || selectedLaporan.dokumentasi_url)
        ? getReportPhotoUrls({ dokumentasi: selectedLaporan.dokumentasi_survei_url || selectedLaporan.dokumentasi_url })
        : []),
      ...(isTitikHasilSurveiGeolistrik && selectedLaporan.foto_scan ? getReportPhotoUrls({ foto_scan: selectedLaporan.foto_scan }) : []),
    ])
    : [];
  const photoFingerprintKey = fotoDetailLaporan.join('\u0000');
  useEffect(() => {
    let active = true;
    const urls = photoFingerprintKey ? photoFingerprintKey.split('\u0000') : [];
    void deduplicateReportPhotoUrlsByContent(urls).then((uniqueUrls) => {
      if (active) setContentDeduplicatedPhotos({ key: photoFingerprintKey, urls: uniqueUrls });
    });
    return () => { active = false; };
  }, [photoFingerprintKey]);
  const visibleFotoDetailLaporan = (contentDeduplicatedPhotos?.key === photoFingerprintKey
    ? contentDeduplicatedPhotos.urls
    : []).filter((url) => !failedPhotoUrls.includes(url));

  const getSumberPelapor = (laporan: ReportRecord): string => {
    return String(laporan.sumber_pelapor || laporan.jenis_pelapor || laporan.sumber_laporan || 'Masyarakat');
  };

  const pilihWilayah = (feature: GeoJSON.Feature, tipe: 'Kecamatan' | 'Desa') => {
    const properties = (feature.properties ?? {}) as ApiRecord;
    const nama = plainText(tipe === 'Desa'
      ? properties.nama_desa || properties.desa
      : properties.nama_kecamatan || properties.kecamatan) || `Wilayah ${tipe.toLowerCase()}`;
    try {
      const luasMeter = turf.area(feature);
      if (!Number.isFinite(luasMeter) || luasMeter <= 0) return;
      setSelectedWilayah({ tipe, nama, luasMeter });
      if (tipe === 'Kecamatan') setSelectedKec(nama);
    } catch (error) {
      console.error(`Gagal menghitung luas ${tipe.toLowerCase()}:`, error);
    }
  };

  const formatLuas = (squareMeters: number) => {
    const squareKilometers = squareMeters / 1_000_000;
    const hectares = squareMeters / 10_000;
    return {
      km: `${squareKilometers.toLocaleString('id-ID', { maximumFractionDigits: 2 })} km²`,
      ha: `${hectares.toLocaleString('id-ID', { maximumFractionDigits: 2 })} ha`,
    };
  };

  const formatTanggalLaporan = (rawValue: unknown): string => {
    if (typeof rawValue !== 'string' || !rawValue.trim()) return '-';
    const value = rawValue.trim();
    const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    // A date-only API value has no time or timezone. Format it as written to
    // avoid Date parsing shifting it to 07.00 WIB.
    if (dateOnly) {
      const [, year, month, day] = dateOnly;
      return `${new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric',
      })} · jam belum tersedia di data laporan`;
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
    }) + ' WIB';
  };

  const handleMarkerClickInternal = (laporan: ReportRecord) => {
    if (onMarkerClick) {
      setSelectedLaporan(null);
      onMarkerClick(laporan);
      return;
    }
    setFailedPhotoUrls([]);
    setSelectedLaporan(laporan);
  }

  const closeModal = () => {
    setFailedPhotoUrls([]);
    setSelectedLaporan(null);
  }

  return (
    <div style={{ height: '100%', width: '100%', position: 'relative', overflow: 'hidden' }}>
      {loading && <div role="status" style={{ position: 'absolute', top: 104, left: '50%', transform: 'translateX(-50%)', zIndex: 1100, padding: '7px 12px', borderRadius: 999, background: 'rgba(255,255,255,.94)', color: '#475569', boxShadow: '0 3px 12px rgba(15,23,42,.18)', fontSize: 11, whiteSpace: 'nowrap' }}>Memuat titik laporan…</div>}
      
      <style>{`
        .label-kecamatan {
          background: transparent !important; border: none !important; box-shadow: none !important;
          color: ${isSatellite ? '#FFFFFF' : '#451A03'} !important; font-weight: 800 !important; font-size: 12px !important;
          text-shadow: ${isSatellite ? '1px 1px 3px #000000, -1px -1px 3px #000000' : '0 0 4px #FFFFFF, 0 0 4px #FFFFFF'} !important;
          text-align: center; -webkit-text-stroke: ${isSatellite ? '0.5px black' : '0.5px white'};
        }
        .label-desa {
          background: transparent !important; border: none !important; box-shadow: none !important;
          color: ${isSatellite ? '#FFFFFF' : '#44403C'} !important; font-weight: 600 !important; font-size: 10px !important;
          text-shadow: ${isSatellite ? '1px 1px 2px #000000, -1px -1px 2px #000000' : '0 0 3px #FFFFFF, 0 0 3px #FFFFFF'} !important;
          -webkit-text-stroke: ${isSatellite ? '0.3px black' : '0.3px white'};
        }
        @keyframes pulse { 0% { transform: scale(1); opacity: 0.6; } 50% { transform: scale(1.05); opacity: 0.3; } 100% { transform: scale(1); opacity: 0.6; } }
        .radius-pulse { animation: pulse 2s ease-in-out infinite; transform-origin: center; }
        .filter-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 8px; cursor: pointer; transition: background 0.15s; user-select: none; }
        .filter-row:hover { background: #f9fafb; }
        .filter-row.active { background: #f0fdf4; }
        .leaflet-popup-content-wrapper { border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
        .leaflet-popup-content { margin: 12px 16px; width: 260px !important; }
        
        .modal-overlay {
          position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
          background: rgba(0,0,0,0.5); z-index: 3000; display: flex; justify-content: center; align-items: center;
          opacity: 0; pointer-events: none; transition: opacity 0.2s ease-in-out;
        }
        .modal-overlay.open { opacity: 1; pointer-events: auto; }
        .modal-content {
          background: white; border-radius: 12px; width: min(94vw, 860px); max-width: 860px; max-height: 88vh;
          box-shadow: 0 10px 25px rgba(0,0,0,0.2); overflow: hidden; display: flex; flex-direction: column;
          transform: translateY(20px); transition: transform 0.2s ease-in-out;
        }
        .modal-overlay.open .modal-content { transform: translateY(0); }
        @media (max-width: 640px) {
          .modal-content { width: calc(100vw - 24px); max-height: 92vh; }
          .report-summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
          .report-details-grid { grid-template-columns: 1fr !important; }
          .report-full-row { grid-column: auto !important; }
        }
      `}</style>

      <MapContainer
        key={mapType} 
        center={[centerLat, centerLng]} 
        zoom={11} 
        style={{ height: '100%', width: '100%', zIndex: 1 }}
        zoomControl={false}
      >
        <MouseTracker onChange={setMouseCoords} />
        <ResizeMap />
        <FlyToLocation targetLocation={targetLocation} />
        <InitialMapFly geoData={geoKecamatan} /> 

        {mapType === 'osm' && (
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
        )}
        {mapType === 'satelit' && (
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
            <Pane name="raster-kekeringan-pane" style={{ zIndex: 405 }}>
              {showPotensiKekeringan && potensiLayer?.image_url && potensiLayer?.bounds && (
                <ImageOverlay
                  url={potensiLayer.image_url}
                  bounds={potensiLayer.bounds}
                  opacity={potensiOpacity}
                />
              )}
            </Pane>

            <Pane name="desa-pane" style={{ zIndex: 430 }}>
              {showDesa && geoDesa && (
                <GeoJSON 
                  data={geoDesa} 
                  style={(feature) => selectedWilayah?.tipe === 'Desa' && feature?.properties?.nama_desa === selectedWilayah.nama
                    ? { ...desaStyle, color: '#b91c1c', weight: 3, fillColor: '#ef4444', fillOpacity: 0.16 }
                    : desaStyle}
                  onEachFeature={(f, l) => {
                    const nama = plainText(f.properties?.nama_desa) || 'Tanpa Nama'
                    l.bindTooltip(nama, { permanent: true, direction: 'center', className: 'label-desa' })
                    l.on('click', () => pilihWilayah(f, 'Desa'))
                  }} 
                />
              )}
            </Pane>

            <Pane name="kecamatan-pane" style={{ zIndex: 410 }}>
              {showKecamatan && geoKecamatan && geoKecamatan.features && geoKecamatan.features.length > 0 && (
                <GeoJSON 
                  data={geoKecamatan} 
                  style={(f) => f?.properties?.nama_kecamatan === selectedKec ? kecActiveStyle : kecBaseStyle} 
                  onEachFeature={(f, l) => {
                    const nama = plainText(f.properties?.nama_kecamatan) || 'Tanpa Nama'
                    l.bindTooltip(nama, { permanent: true, direction: 'center', className: 'label-kecamatan' })
                    l.on('click', () => {
                      if (!isRadiusActive) pilihWilayah(f, 'Kecamatan')
                    })
                  }} 
                />
              )}
            </Pane>

            <Pane name="kabupaten-pane" style={{ zIndex: 420 }}>
              {showKabupaten && geoKabupatenOutline && (
                <>
                  <GeoJSON interactive={false} data={geoKabupatenOutline} style={{ color: isSatellite ? '#FF8A24' : '#292524', weight: 2, opacity: 0.9, fillOpacity: 0 }} />
                </>
              )}
            </Pane>
          </>
        )}

        {!hideLayerPanel && (
          <Pane name="indikator-pane" style={{ zIndex: 460 }}>
            {(Object.keys(indicatorMeta) as IndicatorKey[]).map((key) => {
              const layer = indicatorLayers[key];
              return showIndicators[key] && layer?.features?.length ? (
                <GeoJSON
                  key={`indikator-${key}`}
                  data={layer}
                  style={{ color: indicatorMeta[key].color, weight: 2, fillColor: indicatorMeta[key].color, fillOpacity: 0.12 }}
                  pointToLayer={(feature, latlng) => indicatorPointToLayer(key, feature, latlng)}
                  onEachFeature={(feature, featureLayer) => bindIndicatorPopup(key, feature, featureLayer)}
                />
              ) : null;
            })}
          </Pane>
        )}

        {isRadiusActive && radiusCenter && (
          <Pane name="radius-pane" style={{ zIndex: 450 }}>
            <Circle center={radiusCenter} radius={RADIUS_METERS} pathOptions={{ color: '#16a34a', fillColor: '#22c55e', fillOpacity: 0.15, weight: 2, dashArray: '8 6' }} />
            <Circle center={radiusCenter} radius={RADIUS_METERS} pathOptions={{ color: '#16a34a', fillColor: '#22c55e', fillOpacity: 0.05, weight: 1 }} />
            <Marker position={radiusCenter} icon={L.divIcon({ className: 'radius-center', html: `<div style="background:#16a34a;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] })} />
          </Pane>
        )}

        <Pane name="laporan-pane" style={{ zIndex: 500 }}>
          {laporanMarkerGroups.map(({ key, reports }) => {
            if (role === 'admin' && reports.length > 1) {
              const coords = getCoordinates(reports[0]?.koordinat);
              if (!coords) return null;
              const firstReport = reports.find(isRejectedReport) ?? reports[0];
              if (!firstReport) return null;
              const icon = createCustomIcon(getJenisLaporan(firstReport), getTaskMarkerStatus(firstReport));
              return <Marker key={key} position={[Number(coords[1]), Number(coords[0])]} icon={icon}>
                <Popup>
                  <div style={{ minWidth: 190, maxWidth: 280, display: 'grid', gap: 6 }}>
                    <strong>Daftar laporan pada titik ini</strong>
                    {reports.map((report, index) => <button key={`${report.jenis_laporan}-${report.id}-${index}`} type="button" onClick={() => handleMarkerClickInternal(report)} style={{ padding: '7px 9px', border: '1px solid #e2e8f0', borderRadius: 7, background: '#fff', color: '#334155', textAlign: 'left', cursor: 'pointer', fontSize: 11 }}>
                      {report.alamat_lokasi?.split(',')[0] || report.nama_desa || `Laporan #${report.id}`}
                    </button>)}
                  </div>
                </Popup>
              </Marker>;
            }
            const laporan = reports.find(isRejectedReport)
              ?? (role === 'petugas' ? reports.find((report) => report.is_tugas_petugas) : undefined)
              ?? reports[0];
            const coords = getCoordinates(laporan.koordinat);
            if (!coords) return null;

            const lat = coords[1]; 
            const lng = coords[0]; 
            if (isNaN(lat) || isNaN(lng)) return null;

            const statusRaw = getTaskMarkerStatus(laporan);
            
            // ✅ GUNAKAN FUNGSI BARU UNTUK ICON
            const jenisLaporan = getJenisLaporan(laporan);
            
            return (
              <Marker 
                key={`${laporan.jenis_laporan}-${laporan.id || key}`}
                position={[lat, lng]} 
                zIndexOffset={laporan.is_tugas_petugas ? 1500 : 0}
                icon={createCustomIcon(jenisLaporan, statusRaw)}
                eventHandlers={{
                  click: () => handleMarkerClickInternal(laporan)
                }}
              />
            );
          })}
        </Pane>

        <Pane name="marker-pane" style={{ zIndex: 600 }}>
          {targetLocation && showTargetMarker && (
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

      {!hideLayerPanel && availableYears.length > 0 && (
        <section aria-label="Linimasa laporan" style={{ position: 'absolute', left: '50%', bottom: 14, transform: 'translateX(-50%)', zIndex: 1100, width: 'min(560px, calc(100vw - 32px))', padding: '10px 16px 9px', border: '1px solid rgba(203, 213, 225, .9)', borderRadius: 14, background: 'rgba(255,255,255,.96)', boxShadow: '0 8px 24px rgba(15,23,42,.2)', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ color: '#64748b', fontSize: 10, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>Linimasa laporan</div>
              <strong style={{ color: '#0f172a', fontSize: 17 }}>{activeYear === 'all' ? 'Semua tahun' : activeYear}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span style={{ color: '#64748b', fontSize: 11 }}>{yearFilteredLaporan.length} titik</span>
              <button type="button" onClick={() => setSelectedYear('all')} aria-pressed={activeYear === 'all'} style={{ padding: '6px 10px', border: `1px solid ${activeYear === 'all' ? '#b91c1c' : '#cbd5e1'}`, borderRadius: 9, background: activeYear === 'all' ? '#fef2f2' : '#fff', color: activeYear === 'all' ? '#b91c1c' : '#334155', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>Semua</button>
            </div>
          </div>
          <input
            aria-label="Pilih tahun laporan"
            type="range"
            min={0}
            max={availableYears.length - 1}
            step={1}
            value={activeYear === 'all' ? availableYears.length - 1 : Math.max(0, availableYears.indexOf(activeYear))}
            onChange={(event) => setSelectedYear(availableYears[Number(event.target.value)])}
            style={{ display: 'block', width: '100%', height: 18, margin: '3px 0 0', accentColor: '#b91c1c', cursor: 'pointer' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: 10, lineHeight: 1 }}>{availableYears[0]}<span>{availableYears[availableYears.length - 1]}</span></div>
        </section>
      )}

      {selectedWilayah && !isModeLapor && (
        <section aria-live="polite" style={{ position: 'absolute', left: 16, bottom: 64, zIndex: 1100, width: 'min(280px, calc(100vw - 32px))', padding: 14, border: '1px solid #e2e8f0', borderRadius: 13, background: 'white', boxShadow: '0 8px 24px rgba(15,23,42,.2)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ color: '#64748b', fontSize: 10, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>{selectedWilayah.tipe} terpilih</div>
              <strong style={{ display: 'block', marginTop: 4, color: '#0f172a', fontSize: 15 }}>{selectedWilayah.nama}</strong>
            </div>
            <button type="button" aria-label="Tutup informasi luas wilayah" onClick={() => setSelectedWilayah(null)} style={{ display: 'grid', placeItems: 'center', width: 28, height: 28, flexShrink: 0, border: 0, borderRadius: 8, background: '#f1f5f9', color: '#475569', cursor: 'pointer' }}><X size={16} /></button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
            <div style={{ padding: '9px 10px', borderRadius: 9, background: '#fff7ed' }}><div style={{ color: '#9a3412', fontSize: 10 }}>Luas</div><strong style={{ display: 'block', marginTop: 3, color: '#7c2d12', fontSize: 14 }}>{formatLuas(selectedWilayah.luasMeter).km}</strong></div>
            <div style={{ padding: '9px 10px', borderRadius: 9, background: '#f0f9ff' }}><div style={{ color: '#0369a1', fontSize: 10 }}>Setara</div><strong style={{ display: 'block', marginTop: 3, color: '#0c4a6e', fontSize: 14 }}>{formatLuas(selectedWilayah.luasMeter).ha}</strong></div>
          </div>
          <div style={{ marginTop: 8, color: '#94a3b8', fontSize: 10 }}>Dihitung dari geometri batas wilayah yang tampil pada peta.</div>
        </section>
      )}

      {/* MODAL POP-UP DETAIL LAPORAN */}
      <div className={`modal-overlay ${selectedLaporan ? 'open' : ''}`} onClick={closeModal}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          {selectedLaporan && (
            <>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#1e293b' }}>Detail {getJenisLaporan(selectedLaporan) === 'kekeringan' ? 'Laporan' : 'Pengajuan'}</h3>
                <button type="button" aria-label="Tutup detail laporan" title="Tutup detail" onClick={closeModal} style={{ display: 'grid', placeItems: 'center', width: 34, height: 34, background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 9, cursor: 'pointer', color: '#b91c1c', padding: 0, flexShrink: 0 }}>
                  <X size={20} />
                </button>
              </div>
              
              <div style={{ padding: '18px 24px', overflowY: 'auto', flex: 1 }}>
                {visibleFotoDetailLaporan.length > 0 ? (
                  <div style={{ display: 'flex', gap: 8, marginBottom: 14, overflowX: 'auto', alignItems: 'stretch' }}>
                    {visibleFotoDetailLaporan.map((url, index) => (
                      <figure key={`${url}-${index}`} style={{ flex: '0 0 auto', width: 160, margin: 0, overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: 8, background: '#f8fafc' }}>
                        <img src={url} alt={getJenisLaporan(selectedLaporan) === 'geolistrik' ? `Scan geolistrik ${index + 1}` : `Dokumentasi laporan ${index + 1}`} loading="lazy" onError={() => setFailedPhotoUrls((current) => current.includes(url) ? current : [...current, url])} style={{ display: 'block', width: '100%', height: 116, objectFit: 'cover', background: '#f1f5f9' }} />
                        <figcaption style={{ padding: '7px 8px', color: '#475569', fontSize: 11, fontWeight: 600 }}>{getJenisLaporan(selectedLaporan) === 'geolistrik' ? `Scan geolistrik ${index + 1}` : `Foto dokumentasi ${index + 1}`}</figcaption>
                      </figure>
                    ))}
                  </div>
                ) : fotoDetailLaporan.length > 0 && contentDeduplicatedPhotos?.key !== photoFingerprintKey ? (
                  <div role="status" style={{ marginBottom: 14, color: '#64748b', fontSize: 12 }}>Memeriksa foto dokumentasi…</div>
                ) : (
                  <div style={{ marginBottom: '14px', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px dashed #cbd5e1', textAlign: 'center', color: '#94a3b8' }}>
                    <ImageIcon size={24} style={{ margin: '0 auto 4px', opacity: 0.5 }} />
                    <div style={{ fontSize: '12px' }}>{role === 'warga' ? 'Pelapor tidak melampirkan foto bukti pada laporan ini.' : 'Tidak ada foto terlampir pada laporan ini.'}</div>
                  </div>
                )}

                {getJenisLaporan(selectedLaporan) === 'geolistrik' && keteranganFotoGeolistrik && (
                  <section aria-label="Keterangan foto scan geolistrik" style={{ marginBottom: 14, padding: '11px 12px', border: '1px solid #bfdbfe', borderRadius: 9, background: '#eff6ff' }}>
                    <div style={{ marginBottom: 4, color: '#1e40af', fontSize: 12, fontWeight: 700 }}>Keterangan foto scan geolistrik</div>
                    <div style={{ color: '#334155', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{keteranganFotoGeolistrik}</div>
                  </section>
                )}

                <div className="report-summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '12px', marginBottom: '14px' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Nomor Tiket</div>
                    <div style={{ fontWeight: 600, color: '#0f172a', overflowWrap: 'anywhere' }}>{selectedLaporan.nomor_tiket ?? selectedLaporan.no_tiket ?? selectedLaporan.id ?? '-'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Jenis {getJenisLaporan(selectedLaporan) === 'kekeringan' ? 'Laporan' : 'Pengajuan'}</div>
                    <div style={{ display: 'inline-block', padding: '4px 10px', borderRadius: '16px', fontSize: '12px', fontWeight: 600, background: '#e2e8f0', color: '#334155', textTransform: 'capitalize' }}>
                      {getJenisLaporanLabel(selectedLaporan)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>Tanggal {getJenisLaporan(selectedLaporan) === 'kekeringan' ? 'laporan' : 'pengajuan'}</div>
                    <div style={{ fontWeight: 500, color: '#1e293b' }}>
                      {formatTanggalLaporan(
                        [selectedLaporan.created_at, selectedLaporan.tanggal_pelaporan, selectedLaporan.waktu_penginputan, selectedLaporan.tanggal]
                          .find((value) => typeof value === 'string' && /T\d{2}:\d{2}|\s\d{2}:\d{2}/.test(value))
                        || selectedLaporan.created_at || selectedLaporan.tanggal_pelaporan || selectedLaporan.waktu_penginputan || selectedLaporan.tanggal
                      )}
                    </div>
                  </div>
                  {getJenisLaporan(selectedLaporan) === 'droping' && <div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>Volume air dimohon</div>
                    <div style={{ fontWeight: 600, color: '#0f172a' }}>{Number(selectedLaporan.volume_air || 0).toLocaleString('id-ID')} liter</div>
                  </div>}
                  {(() => {
                    const info = getStatusInfo(getReportStatus(selectedLaporan));
                    return (
                      <div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Status {getJenisLaporan(selectedLaporan) === 'kekeringan' ? 'laporan' : 'pengajuan'}</div>
                        <span style={{ display: 'inline-block', padding: '6px 12px', borderRadius: '12px', fontSize: '13px', fontWeight: 600, background: info.background || `${info.color}20`, color: info.color, border: `1px solid ${info.border || `${info.color}40`}` }}>{info.text}</span>
                      </div>
                    );
                  })()}
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

                <div className="report-details-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px 20px' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>Hak Akses</div>
                    <div style={{ fontWeight: 500, color: '#1e293b' }}>{getSumberPelapor(selectedLaporan)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>Nama {getJenisLaporan(selectedLaporan) === 'kekeringan' ? 'pelapor' : 'pemohon'}</div>
                    <div style={{ fontWeight: 500, color: '#1e293b' }}>{selectedLaporan.nama_pelapor || selectedLaporan.namaPelapor || '-'}</div>
                  </div>
                  <div className="report-full-row" style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Keterangan {getJenisLaporan(selectedLaporan) === 'kekeringan' ? 'Laporan' : 'Pengajuan'}</div>
                    <div style={{ color: '#334155', background: '#f8fafc', padding: '10px', borderRadius: '6px', fontSize: '13px', lineHeight: 1.6, border: '1px solid #e2e8f0', whiteSpace: 'pre-wrap' }}>
                      {selectedLaporan.deskripsi || selectedLaporan.keterangan || selectedLaporan.uraian || `Tidak ada deskripsi ${getJenisLaporan(selectedLaporan) === 'kekeringan' ? 'laporan' : 'pengajuan'}.`}
                    </div>
                  </div>
                  {(selectedLaporan.alamat_lokasi || selectedLaporan.alamat) && (
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>Alamat</div>
                      <div style={{ fontWeight: 500, color: '#1e293b' }}>{selectedLaporan.alamat_lokasi || selectedLaporan.alamat}</div>
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>Desa</div>
                    <div style={{ fontWeight: 500, color: '#1e293b' }}>{plainText(selectedLaporan.nama_desa || selectedLaporan.desa) || '-'}</div>
                  </div>
                </div>

                {selectedLaporan.jenis_laporan === 'kekeringan'
                  && ['diterima', 'disetujui', 'selesai', 'sp03', 'approved'].includes(statusLaporanPublik)
                  && <section style={{ marginTop: 14, padding: 14, border: '1px solid #bfdbfe', borderRadius: 10, background: '#eff6ff' }}>
                    <h4 style={{ margin: '0 0 6px', color: '#1e40af', fontSize: 15 }}>Ajukan tindak lanjut di titik ini</h4>
                    <p style={{ margin: '0 0 12px', color: '#475569', fontSize: 13, lineHeight: 1.55 }}>Lokasi pengajuan akan mengikuti titik laporan kekeringan yang telah disetujui.</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
                      {[
                        { label: 'Ajukan dropping air', path: '/dashboard/warga/pengajuan/dropping-air' },
                        { label: 'Ajukan survei geolistrik', path: '/dashboard/warga/pengajuan/geolistrik' },
                      ].map((action) => <button key={action.path} type="button" onClick={() => void handleFollowup(action.path, action.label)} disabled={checkingFollowupSession} style={{ display: 'inline-flex', alignItems: 'center', padding: '10px 12px', border: 0, borderRadius: 8, background: checkingFollowupSession ? '#64748b' : '#1d4ed8', color: '#fff', fontSize: 13, fontWeight: 700, cursor: checkingFollowupSession ? 'wait' : 'pointer' }}>{checkingFollowupSession ? 'Memeriksa sesi…' : action.label}</button>)}
                    </div>
                  </section>}

                {hasGeolistrikSurveyResult && (
                  <section style={{ gridColumn: '1 / -1', marginTop: 14, padding: 12, border: '1px solid #99f6e4', borderRadius: 10, background: '#f0fdfa' }}>
                    <Link
                      href={`/hasil-survei/${encodeURIComponent(String(selectedLaporan.id ?? selectedLaporan.id_laporan ?? ''))}`}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '13px 15px', border: '1px solid #0f766e', borderRadius: 8, background: '#0f766e', color: '#fff', fontSize: 14, fontWeight: 700, textDecoration: 'none' }}
                    >
                      <span>Lihat hasil survei untuk titik ini</span>
                      <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>›</span>
                    </Link>
                  </section>
                )}

                {hasilSurveiSudahDisetujui && (selectedLaporan.hasil_survei || selectedLaporan.rekomendasi || selectedLaporan.kondisi_survei) && (
                  <section style={{ marginTop: 16, padding: 14, border: '1px solid #bbf7d0', borderRadius: 10, background: '#f0fdf4' }}>
                    <h4 style={{ margin: '0 0 9px', color: '#166534', fontSize: 14 }}>Hasil survei yang telah disetujui</h4>
                    {selectedLaporan.tanggal_survei && <div style={{ marginBottom: 7, color: '#64748b', fontSize: 11 }}>Tanggal survei: {formatTanggalLaporan(selectedLaporan.tanggal_survei)}</div>}
                    {selectedLaporan.kondisi_survei && <div style={{ marginBottom: 7, color: '#334155', fontSize: 12 }}><strong>Kondisi:</strong> {selectedLaporan.kondisi_survei}</div>}
                    {selectedLaporan.hasil_survei && <p style={{ margin: '7px 0', color: '#334155', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{selectedLaporan.hasil_survei}</p>}
                    {selectedLaporan.rekomendasi && <p style={{ margin: '7px 0 0', color: '#334155', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}><strong>Rekomendasi:</strong> {selectedLaporan.rekomendasi}</p>}
                  </section>
                )}

                {(statusLaporanPublik === 'ditolak' || hasilSurveiSudahDisetujui) && selectedLaporan.pesan_feedback && (
                  <section style={{ marginTop: 12, padding: 12, border: `1px solid ${statusLaporanPublik === 'ditolak' ? '#fecaca' : '#bfdbfe'}`, borderRadius: 9, background: statusLaporanPublik === 'ditolak' ? '#fef2f2' : '#eff6ff' }}>
                    <div style={{ marginBottom: 4, color: statusLaporanPublik === 'ditolak' ? '#991b1b' : '#1d4ed8', fontSize: 12, fontWeight: 750 }}>{statusLaporanPublik === 'ditolak' ? 'Feedback admin' : 'Catatan admin untuk pelapor'}</div>
                    <div style={{ color: '#334155', fontSize: 12, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{selectedLaporan.pesan_feedback}</div>
                  </section>
                )}
              </div>

              <div style={{ padding: '16px 20px', borderTop: '1px solid #eee', background: '#f8fafc', display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={closeModal} style={{ padding: '10px 20px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' }}>
                  Tutup Detail
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* SPASIAL ANALISIS DI SISI KIRI */}
      {isRadiusActive && (
        <div onClick={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()} onWheel={(event) => event.stopPropagation()} style={{ position: 'absolute', top: 92, left: 16, zIndex: 1000, width: 'min(360px, calc(100vw - 32px))', maxHeight: 'calc(100% - 108px)', overflowY: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch', boxSizing: 'border-box', background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: 14, boxShadow: '0 12px 34px rgba(15,23,42,.2)', fontSize: 13, borderTop: '3px solid #16a34a' }}>
          <div style={{ fontWeight: 750, marginBottom: 12, color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Radar size={17} color="#16a34a" /> Spasial Analisis</span>
            <button type="button" onClick={handleToggleRadius} aria-label="Tutup analisis spasial" style={{ border: 0, borderRadius: 7, background: '#f1f5f9', color: '#64748b', padding: '4px 8px', cursor: 'pointer', fontSize: 11 }}>Tutup</button>
          </div>
          {!radiusCenter ? (
            <div style={{ padding: 12, border: '1px solid #e2e8f0', borderRadius: 10, background: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                <MapPin size={19} color={radiusLocationStatus === 'loading' ? '#0284c7' : '#64748b'} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <strong style={{ display: 'block', color: '#0f172a', fontSize: 12 }}>{radiusLocationStatus === 'loading' ? 'Mengambil lokasi Anda…' : radiusLocationStatus === 'denied' ? 'Izin lokasi belum diberikan' : radiusLocationStatus === 'unavailable' ? 'Lokasi tidak dapat diambil' : 'Tentukan titik pusat analisis'}</strong>
                  <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 11, lineHeight: 1.45 }}>{radiusLocationStatus === 'loading' ? 'Izinkan akses lokasi pada dialog browser. Proses dapat memerlukan beberapa detik.' : radiusLocationStatus === 'denied' ? 'Izinkan lokasi untuk situs ini melalui ikon pengaturan di bilah alamat, lalu coba lagi. Anda juga bisa memilih titik langsung pada peta.' : radiusLocationStatus === 'unavailable' ? 'Periksa izin lokasi dan koneksi perangkat, atau pilih titik langsung pada peta.' : 'Lokasi perangkat akan digunakan otomatis setelah izin browser diberikan.'}</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 7, marginTop: 10 }}>
                <button type="button" disabled={radiusLocationStatus === 'loading'} onClick={locateRadiusCenter} style={{ flex: 1, padding: '8px 10px', border: 0, borderRadius: 8, background: radiusLocationStatus === 'loading' ? '#cbd5e1' : '#16a34a', color: 'white', cursor: radiusLocationStatus === 'loading' ? 'wait' : 'pointer', fontSize: 11, fontWeight: 700 }}>{radiusLocationStatus === 'loading' ? 'Mencari lokasi…' : 'Gunakan Lokasi Saya'}</button>
                <span style={{ alignSelf: 'center', color: '#94a3b8', fontSize: 10 }}>atau klik peta</span>
              </div>
            </div>
          ) : (
            <>
              <label style={{ display: 'grid', gap: 4, marginBottom: 9, color: '#475569', fontSize: 11, fontWeight: 600 }}>
                Radius analisis
                <select value={radiusKm} onChange={(event) => setRadiusKm(Number(event.target.value))} style={{ width: '100%', padding: '7px 8px', border: '1px solid #cbd5e1', borderRadius: 6, background: 'white', color: '#0f172a' }}>
                  {[1, 2, 3, 4, 5].map((km) => <option key={km} value={km}>{km} km</option>)}
                </select>
              </label>
              <div style={{ marginBottom: 9, padding: '9px 10px', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <div style={{ marginBottom: 6, color: '#0f172a', fontSize: 11, fontWeight: 700 }}>Jenis pengajuan yang dihitung</div>
                {([
                  ['kekeringan', 'Kekeringan'],
                  ['geolistrik', 'Geolistrik'],
                  ['droping', 'Dropping Air'],
                ] as const).map(([key, label]) => (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '3px 0', color: '#475569', fontSize: 11, cursor: 'pointer' }}>
                    <input type="checkbox" checked={analysisFilters[key]} onChange={() => setAnalysisFilters((current) => ({ ...current, [key]: !current[key] }))} />
                    {label}
                  </label>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, color: '#64748b', fontSize: 11 }}>Pusat: {radiusCenter[0].toFixed(5)}, {radiusCenter[1].toFixed(5)}</p>
                  {radiusLocationAccuracy != null && <p style={{ margin: '3px 0 0', color: radiusLocationAccuracy > 100 ? '#b45309' : '#64748b', fontSize: 10 }}>Perkiraan akurasi GPS: ±{Math.round(radiusLocationAccuracy)} m{radiusLocationAccuracy > 100 ? ' · kurang tepat, pilih titik pada peta' : ''}</p>}
                </div>
                <button type="button" disabled={radiusLocationStatus === 'loading'} onClick={locateRadiusCenter} style={{ padding: '5px 8px', border: '1px solid #bbf7d0', borderRadius: 7, background: '#f0fdf4', color: '#15803d', cursor: radiusLocationStatus === 'loading' ? 'wait' : 'pointer', whiteSpace: 'nowrap', fontSize: 10, fontWeight: 650 }}>{radiusLocationStatus === 'loading' ? 'Mencari…' : 'Lokasi saya'}</button>
              </div>
              <div style={{ marginBottom: 9, padding: '10px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#f8fafc' }}>
                <div style={{ marginBottom: 7, color: '#0f172a', fontSize: 11, fontWeight: 750 }}>Ringkasan indikator · radius {radiusKm} km</div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {analysisFilters.kekeringan && <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: '#475569', fontSize: 11 }}><span>Kekeringan</span><strong>{radiusReportCounts.kekeringan}</strong></div>}
                  {analysisFilters.geolistrik && <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: '#475569', fontSize: 11 }}><span>Laporan geolistrik</span><strong>{radiusReportCounts.geolistrik}</strong></div>}
                  {analysisFilters.droping && <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: '#475569', fontSize: 11 }}><span>Dropping Air</span><strong>{radiusReportCounts.droping}</strong></div>}
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: '#475569', fontSize: 11 }}><span>Mata air</span><strong>{radiusIndicatorCounts.mataAir.count}{radiusIndicatorCounts.mataAir.nearestKm != null ? ` · terdekat ${radiusIndicatorCounts.mataAir.nearestKm.toFixed(1)} km` : ''}</strong></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: '#475569', fontSize: 11 }}><span>Embung</span><strong>{radiusIndicatorCounts.embung.count}{radiusIndicatorCounts.embung.nearestKm != null ? ` · terdekat ${radiusIndicatorCounts.embung.nearestKm.toFixed(1)} km` : ''}</strong></div>
                </div>
                <p style={{ margin: '8px 0 0', color: '#94a3b8', fontSize: 9, lineHeight: 1.4 }}>Jumlah dihitung dari titik dalam radius; jarak terdekat memakai lokasi sumber air pada layer.</p>
              </div>
              <div style={{ background: nearbyLaporan.length > 0 ? '#dcfce7' : '#fef3c7', color: nearbyLaporan.length > 0 ? '#166534' : '#92400e', padding: '8px 12px', borderRadius: 6, fontWeight: 600, fontSize: 13, marginBottom: 8 }}>
                {nearbyLaporan.length > 0 ? `📍 ${nearbyLaporan.length} laporan ditemukan` : `⚠️ Tidak ada laporan dalam radius ${radiusKm} km`}
              </div>
              {nearbyLaporan.length > 0 && <button type="button" aria-expanded={showNearbyReportList} onClick={() => setShowNearbyReportList((show) => !show)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '7px 9px', marginBottom: 7, border: '1px solid #bbf7d0', borderRadius: 7, background: '#f0fdf4', color: '#166534', cursor: 'pointer', fontSize: 11, fontWeight: 650 }}>
                {showNearbyReportList ? 'Tutup daftar laporan' : `Lihat ${nearbyLaporan.length} laporan`}
                <ChevronDown size={14} style={{ transform: showNearbyReportList ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
              </button>}
              {nearbyLaporan.length > 0 && showNearbyReportList && (
                <div style={{ maxHeight: 200, overflowY: 'auto', overscrollBehavior: 'contain', border: '1px solid #e2e8f0', borderRadius: 7 }}>
                  {nearbyLaporan.map((l, i) => {
                    const c = getCoordinates(l.koordinat)
                    if (!c) return null
                    const lat = c[1], lng = c[0]
                    const dist = getDistance(radiusCenter[0], radiusCenter[1], lat, lng)
                    const reportKey = l.id ?? l.id_laporan ?? l.laporan_id ?? 'laporan'
                    return (
                      <div key={`${getJenisLaporan(l)}-${reportKey}-${i}`} style={{ padding: '6px 8px', borderBottom: '1px solid #f0f0f0', fontSize: 11, cursor: 'pointer' }} onClick={() => handleMarkerClickInternal(l)}>
                        <div style={{ fontWeight: 600, color: '#333' }}>{getJenisLaporanLabel(l)} - {(dist / 1000).toFixed(2)} km</div>
                        <div style={{ color: '#888', fontSize: 10 }}>{l.nama_pelapor || l.namaPelapor || 'Tanpa Nama'}</div>
                      </div>
                    )
                  })}
                </div>
              )}
              <button onClick={() => { setRadiusCenter(null); }} style={{ marginTop: 8, width: '100%', padding: '6px', background: '#f3f4f6', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11, color: '#666' }}>
                Reset Titik Pusat
              </button>
            </>
          )}
          <button onClick={handleToggleRadius} style={{ marginTop: 6, width: '100%', padding: '6px', background: '#dc2626', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11, color: 'white', fontWeight: 600 }}>
            Matikan Analisis
          </button>
        </div>
      )}

      {/* PANEL LEGENDA (OTOMATIS MUNCUL) */}
      {!hideLayerPanel && isPanelOpen && (
        <div style={{ position: 'absolute', top: 148, right: 20, zIndex: 1000, background: 'white', borderRadius: 10, padding: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.15)', fontSize: 13, width: 260, maxHeight: 'calc(100vh - 200px)', overflowY: 'auto', animation: 'fadeIn 0.2s ease-in-out' }}>
          


          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#000000', display: 'flex', alignItems: 'center', gap: 6 }}> Batas Administratif</div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, cursor: 'pointer', borderBottom: '1px dashed #eee', paddingBottom: 8 }}>
              <input type="checkbox" checked={showKabupaten} onChange={() => setShowKabupaten(!showKabupaten)} />
              <span style={{ width: 20, height: 0, borderBottom: `3px solid ${isSatellite ? '#FF8A24' : '#292524'}`, display: 'inline-block', boxShadow: '0 1px 0 #fff' }}></span>
              <span style={{ fontWeight: 600 }}>Batas Kabupaten</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={showKecamatan} onChange={() => setShowKecamatan(!showKecamatan)} />
              <span style={{ width: 12, height: 12, background: isSatellite ? 'rgba(14,165,233,0.65)' : '#F59E0B', borderRadius: 2, border: `1.5px solid ${isSatellite ? '#7DD3FC' : '#B45309'}` }}></span>
              Batas Kecamatan
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={showDesa} onChange={() => setShowDesa(!showDesa)} />
              <span style={{ width: 12, height: 12, borderBottom: `2px dashed ${isSatellite ? '#38BDF8' : '#57534E'}`, borderRadius: 0 }}></span>
              Batas Desa
            </label>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}><MapIcon size={16} /> Peta Dasar</div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}><input type="radio" name="mapType" checked={mapType === 'osm'} onChange={() => setMapType('osm')} />OSM Jalan Raya</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}><input type="radio" name="mapType" checked={mapType === 'satelit'} onChange={() => setMapType('satelit')} />OSM Citra Satelit</label>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          <div style={{ marginBottom: 16 }}>
            <button type="button" aria-expanded={isReportLegendExpanded} onClick={() => setIsReportLegendExpanded((expanded) => !expanded)} style={{ width: '100%', fontWeight: 700, marginBottom: isReportLegendExpanded ? 8 : 0, color: '#333', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: 0, border: 0, background: 'transparent', cursor: 'pointer', font: 'inherit' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><AlertTriangle size={16} /> Titik Pelaporan</span>
              <ChevronDown size={16} style={{ transition: 'transform 0.2s', transform: isReportLegendExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {isReportLegendExpanded && <>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>Centang untuk menampilkan titik. Tekan nama jenis pengajuan untuk melihat arti ikon dan warna.</div>

            {reportLegendItems.map((item) => (
              <div key={item.key} style={{ marginBottom: 6 }}>
                <div className={`filter-row ${filterJenis[item.key] ? 'active' : ''}`} style={{ padding: '8px 7px' }}>
                  <input type="checkbox" aria-label={`Tampilkan ${item.label}`} checked={filterJenis[item.key]} onChange={() => toggleFilter(item.key)} style={{ cursor: 'pointer' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <button type="button" onClick={() => setExpandedReportLegend((current) => current === item.key ? null : item.key)} aria-expanded={expandedReportLegend === item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%', padding: 0, border: 0, background: 'transparent', textAlign: 'left', color: '#111', cursor: 'pointer', font: 'inherit', fontWeight: 650 }}>
                      <span>{item.label}</span><ChevronDown size={14} aria-hidden="true" style={{ color: '#64748b', transition: 'transform 0.2s', transform: expandedReportLegend === item.key ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                    </button>
                    <div style={{ fontSize: 10, color: '#888' }}>{item.count} laporan</div>
                  </div>
                </div>
                {expandedReportLegend === item.key && (
                  <div style={{ margin: '2px 6px 8px 31px', padding: '9px', borderRadius: 7, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 8 }}>
                      <div style={{ width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: '#eab308', border: '2px solid white', borderRadius: item.shape, transform: item.key === 'droping' ? 'rotate(-45deg)' : 'rotate(45deg)', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
                        <span style={{ color: 'white', fontWeight: 700, fontSize: 12, transform: item.key === 'droping' ? 'rotate(45deg)' : 'rotate(-45deg)' }}><item.Icon size={13} strokeWidth={2.8} style={{ color: 'white', transform: item.key === 'droping' ? 'rotate(45deg)' : 'rotate(-45deg)' }} /></span>
                      </div>
                      <span style={{ color: '#475569', fontSize: 11, lineHeight: 1.4 }}>{item.explanation}</span>
                    </div>
                    <div style={{ color: '#64748b', fontSize: 10, fontWeight: 650, marginBottom: 5 }}>Warna menunjukkan status pengajuan:</div>
                    <div style={{ display: 'grid', gap: 4, color: '#475569', fontSize: 10 }}>
                      <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: '#eab308', marginRight: 6 }} />Menunggu verifikasi</span>
                      <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: '#22c55e', marginRight: 6 }} />Disetujui atau selesai</span>
                      <span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: '#ef4444', marginRight: 6 }} />Ditolak</span>
                    </div>
                  </div>
                )}
              </div>
            ))}

            <label className={`filter-row ${showRejectedReports ? 'active' : ''}`} style={{ padding: '8px 7px', marginTop: 4 }}>
              <input type="checkbox" aria-label="Tampilkan laporan ditolak" checked={showRejectedReports} onChange={() => setShowRejectedReports((show) => !show)} style={{ cursor: 'pointer' }} />
              <span style={{ width: 12, height: 12, flexShrink: 0, borderRadius: '50%', background: '#ef4444', border: '2px solid #fff', boxShadow: '0 1px 3px rgba(0,0,0,.35)' }} />
              <span style={{ flex: 1, color: '#111', fontSize: 11, fontWeight: 650 }}>Laporan Ditolak</span>
              <span style={{ color: '#888', fontSize: 10 }}>{rejectedReportCount}</span>
            </label>

            <button onClick={() => setFilterJenis({ kekeringan: true, geolistrik: true, droping: true })} style={{ marginTop: 8, width: '100%', padding: '6px 10px', background: '#f3f4f6', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11, color: '#374151', fontWeight: 600 }}>
              Tampilkan Semua Jenis
            </button>
            </>}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          <div style={{ marginBottom: 16 }}>
            <button type="button" aria-expanded={isPotensiLegendExpanded} onClick={() => setIsPotensiLegendExpanded((expanded) => !expanded)} style={{ width: '100%', fontWeight: 700, marginBottom: isPotensiLegendExpanded ? 8 : 0, color: '#333', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: 0, border: 0, background: 'transparent', cursor: 'pointer', font: 'inherit' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Layers size={16} /> Potensi Kekeringan</span>
              <ChevronDown size={16} style={{ transition: 'transform 0.2s', transform: isPotensiLegendExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {isPotensiLegendExpanded && (
              <>
                <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>Centang untuk menampilkan peta raster. Tekan judul untuk melihat kelas indeks Natural Jenks.</div>
                <div style={{ marginBottom: 6 }}>
                  <div className={`filter-row ${showPotensiKekeringan ? 'active' : ''}`} style={{ padding: '8px 7px' }}>
                    <input type="checkbox" aria-label="Tampilkan Analisis Potensi Kekeringan" checked={showPotensiKekeringan} onChange={() => setShowPotensiKekeringan((prev) => !prev)} disabled={!potensiLayer} style={{ cursor: potensiLayer ? 'pointer' : 'not-allowed' }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <button type="button" onClick={() => setIsPotensiDetailExpanded((prev) => !prev)} aria-expanded={isPotensiDetailExpanded} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%', padding: 0, border: 0, background: 'transparent', textAlign: 'left', color: '#111', cursor: 'pointer', font: 'inherit', fontWeight: 650 }}>
                        <span>Analisis Potensi Kekeringan</span>
                        <ChevronDown size={14} aria-hidden="true" style={{ color: '#64748b', transition: 'transform 0.2s', transform: isPotensiDetailExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                      </button>
                      <div style={{ fontSize: 10, color: '#888' }}>{potensiLayer ? `${potensiLayer.metode_klasifikasi} · ${potensiLayer.legenda.length} kelas` : 'Layer belum tersedia'}</div>
                    </div>
                  </div>
                  {isPotensiDetailExpanded && potensiLayer && (
                    <div style={{ margin: '2px 6px 8px 31px', padding: '9px', borderRadius: 7, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ color: '#64748b', fontSize: 10, fontWeight: 650, marginBottom: 6 }}>Klasifikasi {potensiLayer.metode_klasifikasi}:</div>
                      <div style={{ display: 'grid', gap: 6, color: '#475569', fontSize: 10 }}>
                        {potensiLayer.legenda.map((item) => (
                          <div key={item.kelas} style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                            <span style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 3, background: item.warna, border: '1px solid rgba(0,0,0,0.15)', marginTop: 2, flexShrink: 0 }} />
                            <div style={{ lineHeight: 1.35 }}>
                              <div style={{ fontWeight: 700, color: '#1e293b' }}>{item.label} <span style={{ fontWeight: 500, color: '#64748b' }}>({item.persentase}%)</span></div>
                              <div style={{ color: '#64748b', fontSize: 10 }}>Indeks: {item.rentang_teks}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px dashed #cbd5e1' }}>
                        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10, color: '#64748b', marginBottom: 3 }}>
                          <span>Transparansi</span><span>{Math.round(potensiOpacity * 100)}%</span>
                        </label>
                        <input type="range" min={0.2} max={1} step={0.05} value={potensiOpacity} onChange={(e) => setPotensiOpacity(Number(e.target.value))} style={{ width: '100%', cursor: 'pointer' }} />
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '12px 0' }} />

          <div style={{ marginBottom: 8 }}>
            <div style={{ fontWeight: 700, marginBottom: 5, color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}><Droplets size={16} /> Indikator Kekeringan</div>
            <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>Tampilkan layer spasial sebagai konteks ketersediaan dan kebutuhan air.</div>
            <div style={{ display: 'grid', gap: 5 }}>
              {(Object.keys(indicatorMeta) as IndicatorKey[]).map((key) => (
                <label key={key} className={`filter-row ${showIndicators[key] ? 'active' : ''}`} style={{ padding: '8px 7px' }}>
                  <input type="checkbox" checked={showIndicators[key]} onChange={() => toggleIndicator(key)} style={{ cursor: 'pointer' }} />
                  <span style={{ width: 13, height: 13, flexShrink: 0, borderRadius: key === 'embung' ? 3 : '50%', background: indicatorMeta[key].color, border: '2px solid white', boxShadow: `0 0 0 1px ${indicatorMeta[key].color}` }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', color: showIndicators[key] ? '#111' : '#64748b', fontSize: 11, fontWeight: 650 }}>{indicatorMeta[key].label}</span>
                    <span style={{ display: 'block', marginTop: 2, color: '#94a3b8', fontSize: 10 }}>{indicatorCounts[key]} titik{indicatorUnavailable.includes(key) ? ' · layer tidak tersedia' : ''}</span>
                  </span>
                </label>
              ))}
            </div>
            <button onClick={() => setShowIndicators({ kekeringan: true, droping: true, mataAir: true, embung: true })} style={{ marginTop: 8, width: '100%', padding: '7px 10px', background: '#f3f4f6', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 11, color: '#374151', fontWeight: 600 }}>
              Tampilkan Semua Indikator
            </button>
          </div>
        </div>
      )}

      {loginPrompt && <div role="dialog" aria-modal="true" aria-labelledby="followup-login-title" style={{ position: 'fixed', inset: 0, zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: 'rgba(15, 23, 42, .55)' }}>
        <div style={{ width: '100%', maxWidth: 420, padding: 24, borderRadius: 16, background: '#fff', boxShadow: '0 20px 60px rgba(0,0,0,.25)', textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, margin: '0 auto 14px', display: 'grid', placeItems: 'center', borderRadius: '50%', background: '#eff6ff', color: '#1d4ed8' }}><AlertTriangle size={23} /></div>
          <h3 id="followup-login-title" style={{ margin: '0 0 8px', color: '#0f172a', fontSize: 18 }}>Login diperlukan</h3>
          <p style={{ margin: '0 0 20px', color: '#475569', fontSize: 14, lineHeight: 1.6 }}>Anda harus login terlebih dahulu untuk {loginPrompt.title.toLowerCase()}. Silakan masuk ke akun Anda untuk melanjutkan pengajuan.</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
            <button type="button" onClick={() => setLoginPrompt(null)} style={{ padding: '10px 15px', border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff', color: '#334155', fontWeight: 650, cursor: 'pointer' }}>Nanti</button>
            <button type="button" onClick={() => router.push('/auth/login')} style={{ padding: '10px 15px', border: 0, borderRadius: 8, background: '#0f766e', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Login sekarang</button>
          </div>
        </div>
      </div>}

      <div style={{ position: 'absolute', bottom: !hideLayerPanel && availableYears.length > 0 ? 100 : 20, left: '50%', transform: 'translateX(-50%)', background: 'white', padding: '8px 20px', borderRadius: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 1000, fontSize: 12, color: '#555', display: 'flex', gap: 12 }}>
        <span>Lat: {mouseCoords.lat.toFixed(4)}°</span>
        <span>|</span>
        <span>Long: {mouseCoords.lng.toFixed(4)}°</span>
      </div>
    </div>
  )
}
