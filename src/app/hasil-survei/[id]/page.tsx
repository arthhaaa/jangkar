'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowLeft, ClipboardList, ExternalLink, MapPin } from 'lucide-react'
import { collectReportPhotos, deduplicateReportPhotoUrls, deduplicateReportPhotoUrlsByContent, resolveReportPhotoUrl } from '@/lib/report-photos'
import { getTeamPetugasNames } from '@/lib/team-petugas'
import { isApiRecord, type ApiRecord } from '@/lib/report-rows'

type SurveyPoint = ApiRecord & {
  id?: string | number
  id_laporan?: string | number
  jenis_laporan?: string
  survei_terpilih?: SurveyPoint
  surveis?: SurveyPoint[]
  waktu_survei?: string
  jam_survei?: string
  created_at?: string
  waktu_penginputan?: string
  tanggal_survei?: string
  dokumentasi_survei_url?: string
  dokumentasi_url?: string
  nama_desa?: string
  desa?: string | (ApiRecord & { nama_desa?: string; nama?: string })
  alamat_lokasi?: string
  alamat?: string
  nomor_tiket?: string | number
  no_tiket?: string | number
  tanggal_pelaporan?: string
  tanggal?: string
  nama_petugas_survei?: string
  nama_petugas?: string
  koordinat?: unknown
  latitude?: string | number
  longitude?: string | number
  deskripsi?: string
  keterangan?: string
  uraian?: string
  catatan_hasil?: string
  hasil_survei?: string
  kondisi_survei?: string
  rekomendasi?: string
}

function formatDate(value?: string) {
  if (!value) return 'Belum tersedia'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  })
}

function formatSurveyTime(value?: string) {
  if (!value) return 'Waktu belum tersedia'
  const text = String(value).trim()
  const timeOnly = text.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (timeOnly) return `${timeOnly[1].padStart(2, '0')}.${timeOnly[2]} WIB`
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return text
  return `${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' })} WIB`
}

function Field({ label, value }: { label: string; value?: string }) {
  return <div style={{ padding: '15px 16px', border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff' }}>
    <div style={{ marginBottom: 6, color: '#64748b', fontSize: 13 }}>{label}</div>
    <div style={{ color: '#0f172a', fontSize: 16, fontWeight: 650, lineHeight: 1.5, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{value || 'Belum tersedia'}</div>
  </div>
}

export default function HasilSurveiPage() {
  const params = useParams<{ id: string }>()
  const [point, setPoint] = useState<SurveyPoint | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [contentDeduplicatedPhotos, setContentDeduplicatedPhotos] = useState<{ key: string; urls: string[] } | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/peta/laporan-daerah', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Data hasil survei tidak dapat dimuat saat ini.')
        return response.json()
      })
      .then((data) => {
        const rows = isApiRecord(data) && Array.isArray(data.laporan) ? data.laporan.filter(isApiRecord) : []
        const found = rows.find((item) =>
          String(item.id ?? item.id_laporan) === String(params.id)
          && (item.jenis_laporan === 'geolistrik' || item.jenis_laporan === 'survei_geolistrik'))
        if (active) {
          if (found) setPoint(found)
          else setError('Hasil survei untuk titik ini belum tersedia atau tidak dapat ditampilkan.')
        }
      })
      .catch(() => { if (active) setError('Terjadi kendala saat memuat hasil survei. Silakan coba kembali dari peta.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [params.id])

  const result = point?.survei_terpilih ?? (Array.isArray(point?.surveis) ? point.surveis[0] : null) ?? point
  const nestedSurvey = point?.survei_terpilih ?? (Array.isArray(point?.surveis) ? point.surveis[0] : null)
  const surveyTime = nestedSurvey?.waktu_survei || nestedSurvey?.jam_survei || nestedSurvey?.created_at || nestedSurvey?.waktu_penginputan
    || (typeof result?.tanggal_survei === 'string' && /T\d{2}:\d{2}|\s\d{2}:\d{2}/.test(result.tanggal_survei) ? result.tanggal_survei : undefined)
  const documentUrl = resolveReportPhotoUrl(point?.dokumentasi_survei_url || point?.dokumentasi_url || result?.dokumentasi_url)
  const photos = deduplicateReportPhotoUrls([
    ...collectReportPhotos(point),
    ...collectReportPhotos(result),
    ...(documentUrl ? collectReportPhotos(documentUrl) : []),
  ].map((photo) => resolveReportPhotoUrl(photo)).filter(Boolean))
  const photoFingerprintKey = photos.join('\u0000')
  useEffect(() => {
    let active = true
    const urls = photoFingerprintKey ? photoFingerprintKey.split('\u0000') : []
    void deduplicateReportPhotoUrlsByContent(urls).then((uniqueUrls) => {
      if (active) setContentDeduplicatedPhotos({ key: photoFingerprintKey, urls: uniqueUrls })
    })
    return () => { active = false }
  }, [photoFingerprintKey])
  const displayedPhotos = contentDeduplicatedPhotos?.key === photoFingerprintKey
    ? contentDeduplicatedPhotos.urls
    : []
  const place = point?.nama_desa || (typeof point?.desa === 'object' ? point?.desa?.nama_desa || point?.desa?.nama : point?.desa)
  const title = point?.alamat_lokasi || point?.alamat || (place ? `Titik survei di ${place}` : 'Hasil survei geolistrik')

  return <main style={{ minHeight: '100vh', padding: '28px 18px 56px', background: '#f1f5f9', color: '#0f172a' }}>
    <div style={{ width: 'min(900px, 100%)', margin: '0 auto' }}>
      <Link href="/peta" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 22, color: '#0f766e', fontWeight: 700, textDecoration: 'none' }}><ArrowLeft size={18} /> Kembali ke peta</Link>
      <header style={{ padding: '28px clamp(20px, 5vw, 42px)', borderRadius: 20, background: '#0f766e', color: '#fff', boxShadow: '0 12px 30px #0f766e2b' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12, fontSize: 13, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase' }}><ClipboardList size={18} /> Informasi publik</div>
        <h1 style={{ margin: 0, fontSize: 'clamp(26px, 5vw, 38px)', lineHeight: 1.2 }}>Hasil Survei Geolistrik</h1>
        <p style={{ margin: '12px 0 0', color: '#ccfbf1', fontSize: 16, lineHeight: 1.6 }}>Informasi hasil survei lapangan untuk membantu masyarakat memahami kondisi titik ini.</p>
      </header>
      {loading ? <section role="status" style={{ marginTop: 18, padding: 28, borderRadius: 16, background: '#fff', color: '#475569' }}>Memuat hasil survei…</section>
        : error ? <section role="status" style={{ marginTop: 18, padding: 28, border: '1px solid #fed7aa', borderRadius: 16, background: '#fff7ed', color: '#9a3412', lineHeight: 1.6 }}>{error}</section>
          : point && <>
            <section style={{ marginTop: 18, padding: '24px clamp(18px, 4vw, 32px)', border: '1px solid #e2e8f0', borderRadius: 16, background: '#fff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, color: '#0f766e', fontSize: 13, fontWeight: 750, textTransform: 'uppercase', letterSpacing: '.04em' }}><MapPin size={17} /> Lokasi survei</div>
              <h2 style={{ margin: '9px 0 20px', fontSize: 23, lineHeight: 1.35 }}>{title}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: 12 }}>
                <Field label="Nomor tiket" value={String(point.nomor_tiket ?? point.no_tiket ?? point.id ?? point.id_laporan ?? params.id)} />
                <Field label="Desa" value={place} />
                <Field label="Alamat" value={point.alamat || point.alamat_lokasi} />
                <Field label="Jenis laporan" value={point.jenis_laporan === 'geolistrik' ? 'Geolistrik' : point.jenis_laporan} />
                <Field label="Tanggal pengajuan" value={formatDate(point.tanggal_pelaporan || point.created_at || point.tanggal)} />
                <Field label="Tanggal survei" value={formatDate(result?.tanggal_survei || point.tanggal_survei)} />
                <Field label="Waktu" value={formatSurveyTime(surveyTime)} />
                <Field label="Tim petugas" value={getTeamPetugasNames(result).join(', ') || getTeamPetugasNames(point).join(', ') || point.nama_petugas_survei || point.nama_petugas || 'Petugas lapangan'} />
                <Field label="Koordinat" value={Array.isArray(point.koordinat) ? `${point.koordinat[1]}, ${point.koordinat[0]}` : point.latitude && point.longitude ? `${point.latitude}, ${point.longitude}` : undefined} />
              </div>
            </section>
            {(point.deskripsi || point.keterangan || point.uraian) && <section style={{ marginTop: 16, padding: '22px clamp(18px, 4vw, 30px)', border: '1px solid #e2e8f0', borderRadius: 16, background: '#fff' }}>
              <h2 style={{ margin: '0 0 10px', fontSize: 19 }}>Keterangan pengajuan</h2>
              <p style={{ margin: 0, color: '#334155', fontSize: 16, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>{point.deskripsi || point.keterangan || point.uraian}</p>
            </section>}
            <section style={{ marginTop: 16, padding: '24px clamp(18px, 4vw, 32px)', border: '1px solid #99f6e4', borderRadius: 16, background: '#f0fdfa' }}>
              <h2 style={{ margin: '0 0 14px', color: '#115e59', fontSize: 20 }}>Ringkasan hasil</h2>
              <p style={{ margin: 0, color: '#334155', fontSize: 17, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{result?.catatan_hasil || point.hasil_survei || 'Catatan hasil survei belum tersedia.'}</p>
              {point.kondisi_survei && <div style={{ marginTop: 18, padding: 15, borderRadius: 10, background: '#fff', color: '#334155', fontSize: 15, lineHeight: 1.65 }}><strong>Kondisi survei</strong><br />{point.kondisi_survei}</div>}
              {(result?.rekomendasi || point.rekomendasi) && <div style={{ marginTop: 12, padding: 15, borderRadius: 10, background: '#fff', color: '#334155', fontSize: 15, lineHeight: 1.65 }}><strong>Rekomendasi</strong><br />{result?.rekomendasi || point.rekomendasi}</div>}
            </section>
            {(photos.length > 0 || documentUrl) && <section style={{ marginTop: 16, padding: '24px clamp(18px, 4vw, 32px)', border: '1px solid #e2e8f0', borderRadius: 16, background: '#fff' }}>
              <h2 style={{ margin: '0 0 15px', fontSize: 20 }}>Foto dan dokumentasi survei</h2>
              {displayedPhotos.length > 0 && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 12 }}>
                {displayedPhotos.map((url, index) => <a key={`${url}-${index}`} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Buka foto dokumentasi ${index + 1}`} style={{ display: 'block', overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: 12, background: '#f8fafc' }}>
                  <img src={url} alt={`Dokumentasi hasil survei ${index + 1}`} loading={index > 1 ? 'lazy' : 'eager'} style={{ display: 'block', width: '100%', height: 240, objectFit: 'cover' }} />
                </a>)}
              </div>}
              {photos.length > 0 && displayedPhotos.length === 0 && <p role="status" style={{ margin: 0, color: '#64748b', lineHeight: 1.6 }}>Memeriksa foto dokumentasi…</p>}
              {photos.length === 0 && <p style={{ margin: 0, color: '#64748b', lineHeight: 1.6 }}>File dokumentasi tersedia melalui tombol berikut.</p>}
              {documentUrl && <a href={documentUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16, padding: '11px 14px', border: '1px solid #0f766e', borderRadius: 9, color: '#0f766e', fontWeight: 750, textDecoration: 'none' }}><ExternalLink size={17} /> Buka file dokumentasi</a>}
            </section>}
            <p style={{ margin: '16px 4px 0', color: '#64748b', fontSize: 13, lineHeight: 1.6 }}>Informasi ini berasal dari data survei yang ditampilkan pada peta JANGKAR.</p>
          </>}
    </div>
  </main>
}
