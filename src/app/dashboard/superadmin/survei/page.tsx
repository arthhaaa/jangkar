'use client'

import { useEffect, useMemo, useState } from 'react'
import { Eye, X } from 'lucide-react'
import { getTeamPetugasNames } from '@/lib/team-petugas'
import { resolveReportPhotoUrl } from '@/lib/report-photos'

type Survey = Record<string, any> & { id: string | number; jenis_survei: string }
type FilterType = 'semua' | 'kekeringan' | 'droping' | 'geolistrik'

function getRows(json: any): any[] {
  if (Array.isArray(json?.data?.data)) return json.data.data
  if (Array.isArray(json?.data)) return json.data
  return Array.isArray(json) ? json : []
}

function surveyType(row: any) {
  const text = [row.jenis_survei, row.jenis_laporan, row.jenis, row.tipe, row.laporan?.jenis_laporan, row.tujuan_droping]
    .filter(Boolean).join(' ').toLowerCase()
  if (text.includes('geo')) return 'geolistrik'
  if (text.includes('drop') || text.includes('air')) return 'droping'
  return 'kekeringan'
}

const typeLabel = (type: string) => type === 'droping' ? 'Dropping Air' : type === 'geolistrik' ? 'Geolistrik' : 'Kekeringan'
const display = (...values: any[]) => {
  const value = values.find((item) => item !== null && item !== undefined && String(item).trim() !== '')
  if (value && typeof value === 'object') return value.nama_panjang ?? value.nama ?? value.nama_desa ?? value.label ?? '-'
  return value ?? '-'
}

export default function SuperadminHasilSurveiPage() {
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterType>('semua')
  const [selected, setSelected] = useState<Survey | null>(null)

  useEffect(() => {
    let active = true
    async function loadSurveys() {
      try {
        const responses = await Promise.all([
          fetch('/api/admin-survei-lapangan', { cache: 'no-store' }),
          fetch('/api/admin-survei-geolistrik', { cache: 'no-store' }).catch(() => null),
        ])
        const [fieldResponse, geoResponse] = responses
        const fieldRows = fieldResponse.ok ? getRows(await fieldResponse.json()) : []
        const geoRows = geoResponse?.ok ? getRows(await geoResponse.json()) : []
        const combined: Survey[] = [
          ...fieldRows.map((row) => ({ ...row, jenis_survei: surveyType(row) })),
          ...geoRows.map((row) => ({ ...row, jenis_survei: 'geolistrik' })),
        ]
        const unique = new Map(combined.map((row) => [`${row.jenis_survei}:${row.id}`, row]))
        if (active) setSurveys(Array.from(unique.values()).sort((a, b) =>
          new Date(b.tanggal_survei || b.created_at || 0).getTime() - new Date(a.tanggal_survei || a.created_at || 0).getTime()
        ))
      } catch (error) {
        console.error('Gagal memuat hasil survei:', error)
        if (active) setSurveys([])
      } finally {
        if (active) setLoading(false)
      }
    }
    loadSurveys()
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => filter === 'semua' ? surveys : surveys.filter((row) => row.jenis_survei === filter), [filter, surveys])

  return (
    <main style={{ minHeight: '100vh', padding: '112px 24px 48px', background: '#f8fafc' }}>
      <section style={{ maxWidth: 1200, margin: '0 auto' }}>
        <h1 style={{ margin: 0, color: '#172033', fontSize: 26 }}>Hasil Survei Lapangan</h1>
        <p style={{ margin: '7px 0 18px', color: '#64748b' }}>Pemantauan hasil survei kekeringan, dropping air, dan geolistrik. Data pada halaman ini hanya dapat dilihat.</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          {(['semua', 'kekeringan', 'droping', 'geolistrik'] as FilterType[]).map((type) => (
            <button key={type} type="button" onClick={() => setFilter(type)} style={{ border: `1px solid ${filter === type ? '#b91c1c' : '#e2e8f0'}`, borderRadius: 999, padding: '8px 14px', background: filter === type ? '#b91c1c' : '#fff', color: filter === type ? '#fff' : '#475569', fontWeight: 700, cursor: 'pointer' }}>
              {type === 'semua' ? 'Semua' : typeLabel(type)}
            </button>
          ))}
          <span style={{ color: '#64748b', fontSize: 13 }}>{filtered.length} hasil</span>
        </div>

        {loading ? <div style={{ padding: 40, borderRadius: 12, background: '#fff', textAlign: 'center', color: '#64748b' }}>Memuat hasil survei...</div>
          : filtered.length === 0 ? <div style={{ padding: 40, border: '1px dashed #cbd5e1', borderRadius: 12, background: '#fff', textAlign: 'center', color: '#64748b' }}>Belum ada hasil survei.</div>
          : <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff', boxShadow: '0 4px 15px rgba(0,0,0,.04)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead><tr style={{ background: '#f1f5f9', color: '#475569' }}>
                {['Tanggal Survei', 'Jenis', 'Kondisi', 'Ringkasan Hasil', 'Aksi'].map((label) => <th key={label} style={{ padding: 14, fontSize: 13 }}>{label}</th>)}
              </tr></thead>
              <tbody>{filtered.map((row) => (
                <tr key={`${row.jenis_survei}:${row.id}`} style={{ borderTop: '1px solid #e2e8f0' }}>
                  <td style={cellStyle}>{row.tanggal_survei ? new Date(row.tanggal_survei).toLocaleDateString('id-ID') : display(row.created_at)}</td>
                  <td style={cellStyle}>{typeLabel(row.jenis_survei)}</td>
                  <td style={cellStyle}>{display(row.kondisi_kekeringan, row.kondisi_droping, row.kondisi, row.status)}</td>
                  <td style={cellStyle}>{display(row.hasil_survei, row.hasil, row.deskripsi).toString().slice(0, 110)}</td>
                  <td style={cellStyle}><button type="button" onClick={() => setSelected(row)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 0, borderRadius: 7, padding: '8px 12px', background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, cursor: 'pointer' }}><Eye size={15} /> Detail</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>}
      </section>

      {selected && <div onClick={() => setSelected(null)} style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'grid', placeItems: 'center', padding: 18, background: 'rgba(15,23,42,.55)' }}>
        <article role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()} style={{ width: 'min(680px, 100%)', maxHeight: '85vh', overflowY: 'auto', borderRadius: 16, background: '#fff', boxShadow: '0 24px 60px rgba(0,0,0,.25)' }}>
          <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px', borderBottom: '1px solid #e2e8f0' }}>
            <div><h2 style={{ margin: 0, fontSize: 20, color: '#172033' }}>Detail Hasil Survei</h2><span style={{ color: '#64748b', fontSize: 13 }}>ID: {selected.id}</span></div>
            <button type="button" aria-label="Tutup detail" onClick={() => setSelected(null)} style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, border: 0, borderRadius: 9, background: '#f1f5f9', cursor: 'pointer' }}><X size={19} /></button>
          </header>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14, padding: 22 }}>
            <Detail label="Jenis Survei" value={typeLabel(selected.jenis_survei)} />
            <Detail label="Tanggal Survei" value={display(selected.tanggal_survei, selected.created_at)} />
            <Detail label="Tim petugas" value={getTeamPetugasNames(selected).join(', ') || display(selected.nama_petugas, 'Petugas lapangan')} />
            <Detail label="Kondisi" value={display(selected.kondisi_kekeringan, selected.kondisi_droping, selected.kondisi, selected.status)} />
            <Detail label="Lokasi" value={display(selected.alamat, selected.alamat_lokasi, selected.nama_desa, selected.desa?.nama_desa)} />
            <Detail label="Hasil Survei" value={display(selected.hasil_survei, selected.hasil, selected.deskripsi)} wide />
            <Detail label="Rekomendasi" value={display(selected.rekomendasi, selected.catatan)} wide />
            {(selected.dokumentasi || selected.foto) && <img src={resolveReportPhotoUrl(selected.dokumentasi || selected.foto)} alt="Dokumentasi survei" style={{ gridColumn: '1 / -1', width: '100%', maxHeight: 320, objectFit: 'contain', borderRadius: 10, background: '#f1f5f9' }} />}
          </div>
        </article>
      </div>}
    </main>
  )
}

const cellStyle: React.CSSProperties = { padding: 14, color: '#334155', fontSize: 13, verticalAlign: 'top' }

function Detail({ label, value, wide = false }: { label: string; value: any; wide?: boolean }) {
  return <div style={{ gridColumn: wide ? '1 / -1' : undefined, padding: 14, border: '1px solid #e2e8f0', borderRadius: 10, background: '#fff' }}>
    <div style={{ marginBottom: 6, color: '#64748b', fontSize: 12, fontWeight: 700 }}>{label}</div>
    <div style={{ color: '#172033', fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{value}</div>
  </div>
}
