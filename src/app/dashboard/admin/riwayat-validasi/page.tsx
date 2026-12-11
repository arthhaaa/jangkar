'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, History } from 'lucide-react'

const unwrap = (value: any) => Array.isArray(value) ? value : Array.isArray(value?.data) ? value.data : []
const statusOf = (row: any) => String(row?.status_efektif || row?.status_pengaduan || row?.status || '').toLowerCase()
const isReviewed = (row: any) => ['diterima','diterima_awal','disetujui','approved','sp02','diproses','proses','sp03','selesai','ditolak','rejected','sp04','dalam_survei'].includes(statusOf(row))

export default function RiwayatValidasiAdminPage() {
  const [rows, setRows] = useState<any[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    fetch('/api/admin-laporan', { cache: 'no-store' }).then(async (response) => {
      const data = await response.json()
      if (!response.ok) throw new Error(data?.message || 'Riwayat validasi gagal dimuat.')
      const all = [...unwrap(data.kekeringan), ...unwrap(data.droping), ...unwrap(data.geolistrik)]
      const actions = all.flatMap((report) => {
        const feedbacks = Array.isArray(report.feedbacks) ? report.feedbacks : report.feedback ? [report.feedback] : []
        if (!feedbacks.length) return isReviewed(report) ? [{ ...report, riwayat: null }] : []
        return feedbacks.map((riwayat: any) => ({ ...report, riwayat }))
      })
      setRows(actions.sort((a, b) => new Date(b.riwayat?.created_at || b.updated_at || b.created_at || 0).getTime() - new Date(a.riwayat?.created_at || a.updated_at || a.created_at || 0).getTime()))
    }).catch((reason) => setError(reason.message || 'Riwayat gagal dimuat.'))
  }, [])
  const count = useMemo(() => rows.length, [rows])
  return <main style={{ minHeight: 'calc(100vh - 80px)', padding: 28, background: '#f8fafc' }}><div style={{ maxWidth: 1100, margin: '0 auto' }}>
    <Link href="/dashboard/admin" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#475569', textDecoration: 'none' }}><ArrowLeft size={17} /> Dashboard admin</Link>
    <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#0f172a' }}><History /> Riwayat validasi laporan</h1>
    <p style={{ color: '#64748b' }}>Catatan tindakan validasi admin untuk laporan yang diproses ({count} tindakan).</p>
    {error ? <p role="alert" style={{ color: '#b91c1c' }}>{error}</p> : <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff' }}><table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}><thead><tr>{['Laporan','Jenis','Tindakan','Catatan admin','Tanggal'].map((label) => <th key={label} style={{ padding: 12, textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: 12 }}>{label}</th>)}</tr></thead><tbody>{rows.map((row, index) => { const status = row.riwayat?.jenis_feedback || row.riwayat?.status || row.status_efektif || row.status_pengaduan || row.status || '-'; const date = row.riwayat?.created_at || row.updated_at || row.created_at; return <tr key={`${row.jenis_laporan}-${row.id}-${index}`}><td style={{ padding: 12, borderBottom: '1px solid #f1f5f9', color: '#0f172a' }}>#{row.nomor_tiket || row.no_tiket || row.id}<br /><small>{row.nama_pelapor || row.nama_pemohon || row.nama || 'Pelapor'}</small></td><td style={{ padding: 12, borderBottom: '1px solid #f1f5f9' }}>{row.jenis_laporan || row.jenis || 'Laporan'}</td><td style={{ padding: 12, borderBottom: '1px solid #f1f5f9', color: String(status).toLowerCase().includes('tolak') || status === 'sp04' ? '#b91c1c' : '#047857', fontWeight: 700 }}>{status}</td><td style={{ padding: 12, borderBottom: '1px solid #f1f5f9', maxWidth: 340 }}>{row.riwayat?.pesan_feedback || row.feedback?.pesan_feedback || '-'}</td><td style={{ padding: 12, borderBottom: '1px solid #f1f5f9' }}>{date ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(new Date(date)) : '-'}</td></tr> })}</tbody></table>{!rows.length && <p style={{ padding: 20, color: '#64748b' }}>Belum ada riwayat validasi.</p>}</div>}
  </div></main>
}
