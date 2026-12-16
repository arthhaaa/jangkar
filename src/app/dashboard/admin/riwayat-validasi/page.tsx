'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, CalendarDays, FileText, History, X } from 'lucide-react'
import { resolveReportPhotoUrl } from '@/lib/report-photos'

type RecordValue = Record<string, unknown>
type HistoryRow = RecordValue & { riwayat?: RecordValue | null }

function isRecord(value: unknown): value is RecordValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrap(value: unknown): HistoryRow[] {
  const outer = isRecord(value) ? value : {}
  const nested = isRecord(outer.data) ? outer.data : {}
  const candidate = Array.isArray(value)
    ? value
    : Array.isArray(outer.data)
      ? outer.data
      : Array.isArray(nested.data)
        ? nested.data
        : []
  return candidate.filter(isRecord)
}

function getText(...values: unknown[]): string {
  const value = values.find((item) => typeof item === 'string' && item.trim())
    ?? values.find((item) => typeof item === 'number')
  return value == null ? '' : String(value)
}

function getStatusKey(row: HistoryRow): string {
  const history = isRecord(row.riwayat) ? row.riwayat : {}
  return getText(
    history.jenis_feedback,
    history.status,
    row.status_efektif,
    row.status_pengaduan,
    row.status,
  ).trim().toLowerCase().replace(/[\s-]+/g, '_')
}

function isReviewed(row: HistoryRow): boolean {
  return [
    'diterima', 'diterima_awal', 'disetujui', 'approved', 'sp02',
    'diproses', 'proses', 'sp03', 'selesai', 'ditolak', 'rejected',
    'sp04', 'dalam_survei',
  ].includes(getStatusKey(row))
}

function collectFeedbackRows(value: unknown): RecordValue[] {
  if (Array.isArray(value)) return value.flatMap(collectFeedbackRows)
  if (!isRecord(value)) return []
  const nested = value.items ?? value.riwayat ?? value.history ?? value.feedbacks ?? value.data
  return nested != null && nested !== value ? collectFeedbackRows(nested) : [value]
}

function getStatusLabel(row: HistoryRow): string {
  const status = getStatusKey(row)
  if (['ditolak', 'rejected', 'sp04'].includes(status)) return 'Ditolak'
  if (status === 'diterima_awal') return 'Diterima · validasi awal'
  if (['diterima', 'disetujui', 'approved', 'sp03'].includes(status)) return 'Disetujui'
  if (['diproses', 'proses', 'sp02', 'dalam_survei'].includes(status)) return 'Diproses'
  if (status === 'selesai') return 'Selesai'
  return status || 'Status tidak tersedia'
}

function getTypeLabel(row: HistoryRow): string {
  const type = getText(row.jenis_laporan, row.jenis).toLowerCase()
  if (type.includes('drop')) return 'Dropping Air'
  if (type.includes('geo')) return 'Geolistrik'
  if (type.includes('kering')) return 'Kekeringan'
  return type || 'Laporan'
}

function getReporterName(row: HistoryRow): string {
  const reporter = isRecord(row.pelapor) ? row.pelapor : {}
  return getText(row.nama_pelapor, row.nama_pemohon, row.nama, reporter.nama_panjang, reporter.nama) || 'Pelapor'
}

function getReporterPhone(row: HistoryRow): string {
  const reporter = isRecord(row.pelapor) ? row.pelapor : {}
  const user = isRecord(row.user) ? row.user : {}
  return getText(
    row.kontak_pelapor,
    row.kontak_pemohon,
    row.nomor_whatsapp,
    row.no_whatsapp,
    row.no_wa,
    row.no_hp,
    row.no_hp_pemohon,
    row.nomor_telepon,
    row.nomor_hp,
    row.telepon,
    row.phone_number,
    row.phone,
    reporter.no_hp,
    reporter.no_hp_pemohon,
    reporter.nomor_whatsapp,
    reporter.no_whatsapp,
    reporter.no_wa,
    reporter.nomor_telepon,
    reporter.nomor_hp,
    reporter.telepon,
    reporter.phone_number,
    reporter.phone,
    user.no_hp,
    user.phone_number,
    user.phone,
  )
}

function getTicket(row: HistoryRow): string {
  return getText(row.nomor_tiket, row.no_tiket, row.kode_laporan) || 'Nomor tiket tidak tersedia'
}

function getNote(row: HistoryRow): string {
  const history = isRecord(row.riwayat) ? row.riwayat : {}
  const feedback = isRecord(row.feedback) ? row.feedback : {}
  return getText(
    history.pesan_feedback,
    history.catatan,
    history.instruksi,
    history.keterangan,
    feedback.pesan_feedback,
    feedback.catatan,
    row.pesan_feedback,
    row.catatan,
    row.keterangan,
  )
}

function getActionDate(row: HistoryRow): unknown {
  const history = isRecord(row.riwayat) ? row.riwayat : {}
  return history.created_at ?? history.tanggal ?? row.updated_at ?? row.created_at
}

function formatDate(value: unknown): string {
  if (value == null || value === '') return 'Tanggal tidak tersedia'
  const text = String(value)
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return text
  const options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }
  const hasTime = /T\d{2}:\d{2}|\s\d{2}:\d{2}/.test(text)
  if (hasTime) options.timeStyle = 'short'
  return `${new Intl.DateTimeFormat('id-ID', options).format(date)}${hasTime ? ' WIB' : ''}`
}

function getPlaceLabel(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (!isRecord(value)) return ''
  return getText(value.nama_desa, value.nama_kecamatan, value.nama, value.label)
}

const documentFields = [
  'url_file', 'file_url', 'url', 'file_path', 'path', 'nama_file',
  'surat_tugas_url', 'url_surat_tugas', 'file_surat_tugas',
  'path_file', 'lampiran_url', 'url_lampiran', 'lampiran', 'lampirans',
  'attachments', 'media', 'file', 'files', 'document', 'dokumen', 'data',
] as const

function collectDocumentPaths(value: unknown): string[] {
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return []
    if (/^[\[{]/.test(text)) {
      try {
        return collectDocumentPaths(JSON.parse(text))
      } catch {
        return [text]
      }
    }
    return [text]
  }
  if (Array.isArray(value)) return value.flatMap(collectDocumentPaths)
  if (!isRecord(value)) return []
  const paths = documentFields.flatMap((field) => collectDocumentPaths(value[field]))
  if (paths.length) return paths
  return Object.entries(value)
    .filter(([key]) => /^\d+$/.test(key) || /^lampiran\[\d+\]$/.test(key))
    .flatMap(([, item]) => collectDocumentPaths(item))
}

function getHistoryDocuments(row: HistoryRow): string[] {
  const history = isRecord(row.riwayat) ? row.riwayat : {}
  const feedback = isRecord(row.feedback) ? row.feedback : {}
  const roots = [history, feedback, row]
  const values: unknown[] = roots.flatMap((root) => [
    root.surat_tugas_url,
    root.url_surat_tugas,
    root.file_surat_tugas,
    root.surat_tugas,
    root.lampiran,
    root.lampirans,
    root.attachments,
    root.media,
  ])
  values.push(
    row.feedbacks,
    row.riwayat_feedback,
    row.feedback_terakhir,
    row.latest_feedback,
    row.riwayat_penugasan_petugas,
    row.riwayat_penugasan,
    row.assignment_history,
  )
  return Array.from(new Set(
    values.flatMap(collectDocumentPaths).map((path) => resolveReportPhotoUrl(path)).filter(Boolean),
  ))
}

function getStatusTone(row: HistoryRow): { color: string; background: string } {
  const status = getStatusKey(row)
  if (['ditolak', 'rejected', 'sp04'].includes(status)) return { color: '#b91c1c', background: '#fef2f2' }
  if (['diterima', 'diterima_awal', 'disetujui', 'approved', 'sp03', 'selesai'].includes(status)) {
    return { color: '#047857', background: '#ecfdf5' }
  }
  return { color: '#b45309', background: '#fffbeb' }
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ minWidth: 0, padding: '11px 12px', borderRadius: 10, background: '#f8fafc' }}>
      <div style={{ marginBottom: 4, color: '#64748b', fontSize: 11 }}>{label}</div>
      <div style={{ color: '#0f172a', fontSize: 13, fontWeight: 650, overflowWrap: 'anywhere' }}>{value || '-'}</div>
    </div>
  )
}

export default function RiwayatLaporanAdminPage() {
  const [rows, setRows] = useState<HistoryRow[]>([])
  const [selectedRow, setSelectedRow] = useState<HistoryRow | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetch('/api/admin-laporan', { cache: 'no-store' })
      .then(async (response) => {
        const data: unknown = await response.json()
        if (!response.ok) {
          const message = isRecord(data) ? getText(data.message) : ''
          throw new Error(message || 'Riwayat laporan gagal dimuat.')
        }
        const payload = isRecord(data) ? data : {}
        const reports = [
          ...unwrap(payload.kekeringan),
          ...unwrap(payload.droping),
          ...unwrap(payload.geolistrik),
        ]
        const actions: HistoryRow[] = reports.flatMap((report): HistoryRow[] => {
          const seenFeedbacks = new Set<string>()
          const feedbackRows = [
            report.feedbacks,
            report.riwayat_feedback,
            report.riwayat,
            report.feedback,
            report.feedback_terakhir,
            report.latest_feedback,
          ].flatMap(collectFeedbackRows).filter((feedback) => {
            const key = getText(
              feedback.id,
              `${getText(feedback.jenis_feedback, feedback.status)}:${getText(feedback.created_at, feedback.tanggal)}:${getText(feedback.pesan_feedback, feedback.catatan)}`,
            )
            if (seenFeedbacks.has(key)) return false
            seenFeedbacks.add(key)
            return true
          })
          if (!feedbackRows.length) return isReviewed(report) ? [{ ...report, riwayat: null }] : []
          return feedbackRows.map((riwayat): HistoryRow => ({ ...report, riwayat }))
        })
        actions.sort((a, b) => {
          const aDate = new Date(String(getActionDate(a) ?? 0)).getTime()
          const bDate = new Date(String(getActionDate(b) ?? 0)).getTime()
          return (Number.isNaN(bDate) ? 0 : bDate) - (Number.isNaN(aDate) ? 0 : aDate)
        })
        if (active) setRows(actions)
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Riwayat laporan gagal dimuat.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selectedRow) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedRow(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selectedRow])

  const selectedDocuments = selectedRow ? getHistoryDocuments(selectedRow) : []

  return (
    <main style={{ minHeight: 'calc(100vh - 80px)', padding: 'clamp(18px, 4vw, 36px)', background: '#f8fafc' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <Link href="/dashboard/admin" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#475569', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
          <ArrowLeft size={17} /> Dashboard admin
        </Link>

        <section style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '18px 0 20px', padding: '20px 22px', border: '1px solid #e2e8f0', borderRadius: 16, background: '#fff', boxShadow: '0 4px 18px rgba(15, 23, 42, .04)' }}>
          <div style={{ display: 'grid', width: 46, height: 46, flex: '0 0 46px', placeItems: 'center', borderRadius: 13, color: '#b91c1c', background: '#fef2f2' }}>
            <History size={22} />
          </div>
          <div>
            <span style={{ color: '#b91c1c', fontSize: 10, fontWeight: 800, letterSpacing: '.12em' }}>ARSIP ADMIN</span>
            <h1 style={{ margin: '3px 0 4px', color: '#0f172a', fontSize: 'clamp(22px, 4vw, 30px)', lineHeight: 1.2 }}>Riwayat Laporan</h1>
            <p style={{ margin: 0, color: '#64748b', fontSize: 13 }}>
              Catatan tindakan dan penugasan untuk laporan yang telah diproses · {rows.length} aktivitas
            </p>
          </div>
        </section>

        {error && <div role="alert" style={{ marginBottom: 16, padding: 13, border: '1px solid #fecaca', borderRadius: 10, color: '#b91c1c', background: '#fef2f2', fontSize: 13 }}>{error}</div>}
        {loading ? (
          <p role="status" style={{ padding: 24, color: '#64748b', textAlign: 'center' }}>Memuat riwayat laporan...</p>
        ) : !error && rows.length === 0 ? (
          <div style={{ padding: 32, border: '1px dashed #cbd5e1', borderRadius: 14, color: '#64748b', background: '#fff', textAlign: 'center' }}>
            Belum ada laporan yang tercatat dalam riwayat.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 14 }}>
            {rows.map((row, index) => {
              const status = getStatusLabel(row)
              const tone = getStatusTone(row)
              const note = getNote(row)
              const history = isRecord(row.riwayat) ? row.riwayat : {}
              const key = `${getTypeLabel(row)}-${getText(row.id, row.id_laporan, row.laporan_id) || index}-${getText(history.id, history.created_at) || index}`
              return (
                <article key={key} style={{ display: 'flex', minWidth: 0, flexDirection: 'column', gap: 13, padding: 17, border: '1px solid #e2e8f0', borderRadius: 14, background: '#fff', boxShadow: '0 3px 12px rgba(15, 23, 42, .035)' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: '#0f172a', fontSize: 15, fontWeight: 750, overflowWrap: 'anywhere' }}>{getTicket(row)}</div>
                      <div style={{ marginTop: 4, color: '#64748b', fontSize: 12 }}>{getReporterName(row)} · {getTypeLabel(row)}</div>
                    </div>
                    <span style={{ flex: '0 0 auto', padding: '5px 9px', borderRadius: 999, color: tone.color, background: tone.background, fontSize: 11, fontWeight: 750 }}>{status}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64748b', fontSize: 12 }}>
                    <CalendarDays size={14} /> {formatDate(getActionDate(row))}
                  </div>

                  <div style={{ minHeight: 60, padding: 11, borderRadius: 10, background: '#f8fafc' }}>
                    <div style={{ marginBottom: 4, color: '#64748b', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em' }}>Catatan admin</div>
                    <p style={{ display: '-webkit-box', margin: 0, overflow: 'hidden', color: '#334155', fontSize: 12, lineHeight: 1.55, whiteSpace: 'pre-wrap', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2 }}>
                      {note || 'Tidak ada catatan pada riwayat ini.'}
                    </p>
                  </div>

                  <button type="button" onClick={() => setSelectedRow(row)} style={{ display: 'inline-flex', minHeight: 40, alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 'auto', border: '1px solid #fecaca', borderRadius: 9, color: '#b91c1c', background: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                    <FileText size={15} /> Lihat detail
                  </button>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {selectedRow && (() => {
        const desa = getPlaceLabel(selectedRow.desa ?? selectedRow.nama_desa)
        const kecamatan = getPlaceLabel(selectedRow.kecamatan ?? selectedRow.nama_kecamatan)
        const address = getText(selectedRow.alamat_lokasi, selectedRow.alamat)
        const note = getNote(selectedRow)
        return (
          <div
            role="presentation"
            onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedRow(null) }}
            style={{ position: 'fixed', zIndex: 3000, inset: 0, display: 'grid', placeItems: 'center', padding: 14, background: 'rgba(15, 23, 42, .58)' }}
          >
            <section role="dialog" aria-modal="true" aria-labelledby="history-detail-title" style={{ display: 'flex', width: 'min(760px, calc(100vw - 28px))', maxHeight: 'min(88vh, 900px)', flexDirection: 'column', overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: 16, background: '#fff', boxShadow: '0 24px 70px rgba(15, 23, 42, .3)' }}>
              <header style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 14, padding: '18px 20px', borderBottom: '1px solid #e2e8f0' }}>
                <div>
                  <span style={{ color: '#b91c1c', fontSize: 10, fontWeight: 800, letterSpacing: '.1em' }}>DETAIL RIWAYAT LAPORAN</span>
                  <h2 id="history-detail-title" style={{ margin: '4px 0 0', color: '#0f172a', fontSize: 20 }}>{getTicket(selectedRow)}</h2>
                </div>
                <button type="button" onClick={() => setSelectedRow(null)} aria-label="Tutup detail riwayat" style={{ display: 'grid', width: 34, height: 34, flex: '0 0 34px', placeItems: 'center', border: 0, borderRadius: 9, color: '#475569', background: '#f1f5f9', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </header>

              <div style={{ overflowY: 'auto', padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 9 }}>
                  <DetailField label="Pelapor" value={getReporterName(selectedRow)} />
                  <DetailField label="Nomor telepon" value={getReporterPhone(selectedRow) || '-'} />
                  <DetailField label="Jenis laporan" value={getTypeLabel(selectedRow)} />
                  <DetailField label="Status tindakan" value={getStatusLabel(selectedRow)} />
                  <DetailField label="Desa" value={desa || '-'} />
                  <DetailField label="Kecamatan" value={kecamatan || '-'} />
                  <DetailField label="Tanggal tindakan" value={formatDate(getActionDate(selectedRow))} />
                  {address && <DetailField label="Alamat" value={address} />}
                </div>

                <section style={{ marginTop: 14, padding: 14, border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff' }}>
                  <h3 style={{ margin: '0 0 7px', color: '#0f172a', fontSize: 14 }}>Keterangan admin</h3>
                  <p style={{ margin: 0, color: note ? '#334155' : '#64748b', fontSize: 13, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                    {note || 'Tidak ada keterangan admin pada catatan tindakan ini.'}
                  </p>
                </section>

                <section style={{ marginTop: 14, padding: 14, border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff' }}>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, margin: '0 0 10px', color: '#0f172a', fontSize: 14 }}>
                    <FileText size={16} color="#b91c1c" /> Surat penugasan
                  </h3>
                  {selectedDocuments.length ? selectedDocuments.map((url, index) => {
                    const path = url.split(/[?#]/, 1)[0]
                    const label = path.split('/').pop() || `Surat tugas ${index + 1}`
                    const isPdf = /\.pdf$/i.test(path)
                    const isImage = /\.(?:png|jpe?g|gif|webp)$/i.test(path)
                    return (
                      <div key={`${url}-${index}`} style={{ marginTop: index ? 12 : 0 }}>
                        <a href={url} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#b91c1c', fontSize: 12, fontWeight: 700, overflowWrap: 'anywhere' }}>
                          <FileText size={14} /> Buka/unduh {label}
                        </a>
                        {isPdf && <iframe src={url} title={`Pratinjau surat penugasan ${index + 1}`} style={{ display: 'block', width: '100%', height: 320, marginTop: 9, border: '1px solid #e2e8f0', borderRadius: 9, background: '#f8fafc' }} />}
                        {isImage && <Image src={url} alt={`Surat penugasan ${index + 1}`} width={1000} height={700} unoptimized style={{ display: 'block', width: '100%', height: 'auto', maxHeight: 380, marginTop: 9, border: '1px solid #e2e8f0', borderRadius: 9, background: '#f8fafc', objectFit: 'contain' }} />}
                      </div>
                    )
                  }) : (
                    <p style={{ margin: 0, color: '#64748b', fontSize: 12, lineHeight: 1.55 }}>
                      Lampiran surat penugasan tidak tersedia pada data riwayat ini.
                    </p>
                  )}
                </section>
              </div>
            </section>
          </div>
        )
      })()}
    </main>
  )
}
