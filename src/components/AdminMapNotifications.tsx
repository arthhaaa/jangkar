'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Bell, X } from 'lucide-react'
import { getAssignedPetugasIds } from '@/lib/petugas-assignments'
import { getTeamPetugasNames } from '@/lib/team-petugas'

type AdminReport = Record<string, unknown> & {
  admin?: AdminReport
  alamat_lokasi?: string
  created_at?: string | number
  data?: unknown
  desa?: string | { nama_desa?: string; [key: string]: unknown }
  dikirim_oleh?: AdminReport
  feedback?: AdminReport
  feedback_terakhir?: AdminReport
  feedbacks?: AdminReport[]
  history?: unknown
  id?: string | number
  id_laporan?: string | number
  id_petugas?: string | number
  id_user_petugas?: string | number
  items?: unknown
  jenis_feedback?: string
  jenis_laporan?: string
  kecamatan?: string | { nama_kecamatan?: string; [key: string]: unknown }
  latest_feedback?: AdminReport
  nama?: string
  nama_admin?: string
  nama_desa?: string
  nama_kecamatan?: string
  nama_petugas?: string
  nama_panjang?: string
  nama_panjang_petugas?: string
  no_tiket?: string | number
  nomor_tiket?: string | number
  petugas_id?: string | number
  petugas_nama?: string
  petugas?: AdminReport
  riwayat?: unknown
  riwayat_penugasan_petugas?: unknown
  status?: string
  status_efektif?: string
  status_laporan?: string
  status_pengaduan?: string
  survei_lapangan?: unknown[]
  surveiLapangan?: unknown[]
  tahap_feedback?: string
  tanggal_pelaporan?: string | number
  user?: AdminReport
  user_id?: string | number
}
type NotificationTab = 'baru' | 'tervalidasi' | 'penugasan'
type NotificationType = 'semua' | 'survei' | 'pengaduan'

const settledStatuses = new Set(['diterima', 'diterima_awal', 'disetujui', 'approved', 'sp02', 'diproses', 'proses', 'sp03', 'selesai', 'ditolak', 'rejected', 'sp04'])

function getReportStatus(report: AdminReport) {
  const feedbacks = Array.isArray(report?.feedbacks) ? report.feedbacks : []
  const latest = report?.feedback_terakhir ?? report?.latest_feedback ?? report?.feedback ?? feedbacks[0]
  const feedbackStatus = latest?.status_efektif || latest?.status_laporan || latest?.status_pengaduan || latest?.status
    || (latest?.jenis_feedback === 'diterima'
      ? latest?.tahap_feedback === 'keputusan_akhir' ? 'diterima' : 'diterima_awal'
      : latest?.jenis_feedback)
  return String(report?.status_laporan || report?.status_pengaduan || report?.status || report?.status_efektif || feedbackStatus || 'menunggu').toLowerCase()
}

function isNewReport(report: AdminReport) {
  return !settledStatuses.has(getReportStatus(report))
}

function isRecord(value: unknown): value is AdminReport {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getRows(payload: unknown): AdminReport[] {
  if (!isRecord(payload)) return []
  return ['kekeringan', 'droping', 'geolistrik'].flatMap((key) => {
    const layer = payload[key]
    const layerRecord = isRecord(layer) ? layer : null
    const value = layerRecord?.data ?? layer
    return Array.isArray(value) ? value.flatMap((item): AdminReport[] => {
      if (!isRecord(item)) return []
      return [{ ...item, jenis_laporan: item.jenis_laporan || key }]
    }) : []
  })
}

function getHistoryRows(value: unknown): AdminReport[] {
  if (Array.isArray(value)) return value.flatMap(getHistoryRows)
  if (!isRecord(value)) return []
  const nested = value.data ?? value.items ?? value.riwayat ?? value.history
  return nested && nested !== value ? getHistoryRows(nested) : [value]
}

function getAssignmentNames(record: AdminReport) {
  const names = getTeamPetugasNames(record)
  if (names.length) return names
  const singleName = record.nama_petugas ?? record.nama_panjang_petugas ?? record.petugas_nama
    ?? record.user?.nama_panjang ?? record.user?.nama ?? record.petugas?.nama_panjang ?? record.petugas?.nama ?? record.petugas?.nama_petugas
  return singleName ? [String(singleName)] : []
}

function getAssignmentIds(record: AdminReport) {
  const ids = getAssignedPetugasIds(record)
  if (ids.length) return ids
  const singleId = record.id_petugas ?? record.petugas_id ?? record.id_user_petugas ?? record.user_id
  return singleId == null ? [] : [String(singleId)]
}

function isSurveyReport(report: AdminReport) {
  const status = getReportStatus(report)
  return status === 'diterima_awal' || status === 'dalam_survei'
    || getAssignedPetugasIds(report).length > 0
    || getHistoryRows(report.riwayat_penugasan_petugas).length > 0
    || Boolean(report.survei_lapangan?.length || report.surveiLapangan?.length)
}

function getAssignmentEvents(reports: AdminReport[]) {
  const events: { report: AdminReport; feedback: AdminReport; petugas: string[]; ids: string[]; date: string }[] = []
  reports.forEach((report) => {
    const explicitHistory = getHistoryRows(report.riwayat_penugasan_petugas)
    const explicitEvents = explicitHistory.map((feedback) => ({
      feedback,
      petugas: getAssignmentNames(feedback),
      ids: getAssignmentIds(feedback),
    })).filter((event) => event.petugas.length > 0 || event.ids.length > 0)
    const feedbacks = Array.isArray(report.feedbacks) ? report.feedbacks.filter(isRecord) : []
    const legacyHistory = [...feedbacks, report.feedback_terakhir, report.latest_feedback, report.feedback]
      .filter((feedback, index, all): feedback is AdminReport => Boolean(feedback) && all.indexOf(feedback) === index)
      .map((feedback) => ({
        feedback,
        petugas: getAssignmentNames(feedback),
        ids: getAssignmentIds(feedback),
      }))
      .filter((event) => event.petugas.length > 0 || event.ids.length > 0)
    const history = explicitEvents.length ? explicitEvents : legacyHistory

    const assignmentRecords = history.length ? history : (() => {
      const petugas = getTeamPetugasNames(report)
      const ids = getAssignedPetugasIds(report)
      return petugas.length || ids.length ? [{ feedback: report, petugas, ids }] : []
    })()

    const seenAssignments = new Set<string>()
    assignmentRecords.forEach(({ feedback, petugas, ids }) => {
      const date = String(feedback.tanggal_pengiriman ?? feedback.waktu_pengiriman ?? feedback.tanggal_penugasan ?? feedback.tanggal_dikirim ?? feedback.waktu_dikirim ?? feedback.assigned_at ?? feedback.created_at ?? feedback.tanggal_feedback ?? feedback.updated_at ?? report.updated_at ?? report.created_at ?? '')
      const eventId = String(feedback.id ?? `${date}:${[...petugas, ...ids].sort().join(',')}`)
      if (seenAssignments.has(eventId)) return
      seenAssignments.add(eventId)
      events.push({
        report,
        feedback,
        petugas: petugas.length ? petugas : ids,
        ids,
        date,
      })
    })
  })

  return events.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
}

function getTicket(report: AdminReport) {
  return String(report.nomor_tiket ?? report.no_tiket ?? report.id ?? report.id_laporan ?? '-')
}

function getTypeLabel(report: AdminReport) {
  return report.jenis_laporan === 'droping' ? 'Dropping air' : report.jenis_laporan === 'geolistrik' ? 'Geolistrik' : 'Kekeringan'
}

function getLocation(report: AdminReport) {
  const address = typeof report.alamat_lokasi === 'string' ? report.alamat_lokasi.split(',')[0] : undefined
  const village = typeof report.desa === 'object' && report.desa !== null ? report.desa.nama_desa : report.desa
  return String(address || report.nama_desa || village || 'Lokasi laporan')
}

function getAreaName(value: AdminReport['desa'] | AdminReport['kecamatan'], key: 'nama_desa' | 'nama_kecamatan') {
  if (typeof value === 'string') return value
  return value?.[key]
}

function formatAssignmentDate(value: string) {
  if (!value) return 'Waktu pengiriman tidak tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Waktu pengiriman tidak tersedia'
  return `${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(date)} WIB`
}

function matchesType(report: AdminReport, filter: NotificationType) {
  if (filter === 'semua') return true
  return filter === 'survei' ? isSurveyReport(report) : !isSurveyReport(report)
}

export default function AdminMapNotifications() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [reports, setReports] = useState<AdminReport[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<NotificationTab>('baru')
  const [typeFilter, setTypeFilter] = useState<NotificationType>('semua')

  useEffect(() => {
    let active = true
    let interval: number | undefined
    const refresh = async () => {
      try {
        const response = await fetch('/api/admin-laporan', { cache: 'no-store' })
        if (!response.ok) return
        const rows = getRows(await response.json())
        if (active) setReports(rows)
      } catch {
        // Keep the last loaded notifications during temporary network errors.
      }
    }

    void fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return null
        const payload = await response.json()
        return { profile: payload.data?.user ?? payload.data ?? payload.user ?? payload, role: payload.data?.role ?? payload.role }
      })
      .then((result) => {
        if (!active || (result?.role !== 'admin' && result?.role !== 'adm' && result?.profile?.id_role !== 'adm')) return
        setIsAdmin(true)
        void refresh()
        interval = window.setInterval(() => {
          if (document.visibilityState === 'visible' && active) void refresh()
        }, 15000)
        window.addEventListener('focus', refresh)
      })
      .catch(() => undefined)

    return () => {
      active = false
      if (interval !== undefined) window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  const pendingCount = useMemo(() => reports.filter(isNewReport).length, [reports])
  const validatedCount = reports.length - pendingCount
  const assignments = useMemo(() => getAssignmentEvents(reports), [reports])
  const currentReports = useMemo(() => reports.filter((report) => {
    const statusMatches = activeTab === 'baru' ? isNewReport(report) : activeTab === 'tervalidasi' ? !isNewReport(report) : isSurveyReport(report)
    return statusMatches && matchesType(report, typeFilter)
  }).sort((a, b) => new Date(String(b.created_at || b.tanggal_pelaporan || 0)).getTime() - new Date(String(a.created_at || a.tanggal_pelaporan || 0)).getTime()), [activeTab, reports, typeFilter])
  const currentAssignments = useMemo(() => assignments.filter((event) => matchesType(event.report, typeFilter)), [assignments, typeFilter])

  if (!isAdmin) return null

  return (
    <div style={{ position: 'absolute', zIndex: 1200, top: 96, left: 16 }}>
      <button type="button" aria-label={`${pendingCount} laporan baru`} aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)} style={{ position: 'relative', display: 'grid', placeItems: 'center', width: 48, height: 48, border: '1px solid #e2e8f0', borderRadius: 15, background: 'white', color: '#334155', boxShadow: '0 8px 24px #0f172a25', cursor: 'pointer' }}>
        <Bell size={21} />
        <span style={{ position: 'absolute', top: -7, right: -7, minWidth: 21, height: 21, display: 'grid', placeItems: 'center', padding: '0 4px', border: '2px solid white', borderRadius: 999, background: '#b91c1c', color: 'white', fontSize: 10, fontWeight: 800 }}>{pendingCount > 99 ? '99+' : pendingCount}</span>
      </button>

      {isOpen && <section aria-label="Notifikasi laporan dan tugas petugas" style={{ position: 'absolute', top: 58, left: 0, width: 'min(460px, calc(100vw - 32px))', maxHeight: 'min(72vh, 620px)', display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: 15, background: 'white', boxShadow: '0 16px 40px #0f172a30' }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 16px', borderBottom: '1px solid #e2e8f0' }}>
          <div><strong style={{ color: '#0f172a', fontSize: 14 }}>Notifikasi laporan</strong><div style={{ marginTop: 3, color: '#64748b', fontSize: 11 }}>{activeTab === 'baru' ? `${pendingCount} laporan baru` : activeTab === 'tervalidasi' ? `${validatedCount} laporan tervalidasi` : `${assignments.length} riwayat pengiriman petugas`}</div></div>
          <button type="button" aria-label="Tutup notifikasi" onClick={() => setIsOpen(false)} style={{ display: 'grid', placeItems: 'center', width: 30, height: 30, border: 0, borderRadius: 8, background: '#f1f5f9', color: '#475569', cursor: 'pointer' }}><X size={17} /></button>
        </header>

        <div style={{ display: 'flex', flexShrink: 0, gap: 6, padding: '10px 10px 4px' }}>
          {[
            { id: 'baru' as const, label: `Laporan Baru (${pendingCount})` },
            { id: 'tervalidasi' as const, label: `Tervalidasi (${validatedCount})` },
            { id: 'penugasan' as const, label: `Riwayat Petugas (${assignments.length})` },
          ].map((tab) => <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} style={{ flex: 1, minWidth: 0, minHeight: 34, padding: '6px 7px', border: `1px solid ${activeTab === tab.id ? '#b91c1c' : '#e2e8f0'}`, borderRadius: 8, background: activeTab === tab.id ? '#b91c1c' : '#fff', color: activeTab === tab.id ? '#fff' : '#64748b', fontSize: 10, fontWeight: 750, lineHeight: 1.2, cursor: 'pointer' }}>{tab.label}</button>)}
        </div>

        <div style={{ display: 'flex', flexShrink: 0, gap: 6, overflowX: 'auto', overflowY: 'hidden', padding: '8px 10px 10px', scrollbarWidth: 'none' }}>
          {[
            { id: 'semua' as const, label: 'Semua' },
            { id: 'survei' as const, label: 'Survei' },
            { id: 'pengaduan' as const, label: 'Pengaduan' },
          ].map((filter) => <button key={filter.id} type="button" onClick={() => setTypeFilter(filter.id)} style={{ flexShrink: 0, minHeight: 28, padding: '5px 11px', border: `1px solid ${typeFilter === filter.id ? '#b91c1c' : '#e2e8f0'}`, borderRadius: 999, background: typeFilter === filter.id ? '#b91c1c' : '#fff', color: typeFilter === filter.id ? '#fff' : '#64748b', fontSize: 10, fontWeight: 750, cursor: 'pointer' }}>{filter.label}</button>)}
        </div>

        <div style={{ overflowY: 'auto', padding: 8 }}>
          {activeTab === 'penugasan' ? currentAssignments.length ? currentAssignments.map((event, index) => {
            const ticket = getTicket(event.report)
            const petugas = event.petugas.join(', ')
            const sender = event.feedback.admin?.nama_panjang ?? event.feedback.admin?.nama ?? event.feedback.nama_admin ?? event.feedback.dikirim_oleh?.nama_panjang ?? event.feedback.dikirim_oleh?.nama
            return <article key={`${event.report.jenis_laporan}:${ticket}:${event.date}:${index}`} style={{ padding: 10, borderBottom: '1px solid #f1f5f9', borderRadius: 8 }}>
              <strong style={{ display: 'block', color: '#0f172a', fontSize: 12 }}>{getLocation(event.report)}</strong>
              <span style={{ display: 'block', marginTop: 4, color: '#64748b', fontSize: 11 }}>Tiket {ticket} · {getTypeLabel(event.report)}</span>
              <span style={{ display: 'block', marginTop: 4, color: '#0f766e', fontSize: 11 }}>Petugas: {petugas || 'Nama petugas tidak tersedia'}</span>
              {sender && <span style={{ display: 'block', marginTop: 3, color: '#64748b', fontSize: 10 }}>Dikirim oleh: {sender}</span>}
              <span style={{ display: 'block', marginTop: 3, color: '#94a3b8', fontSize: 10 }}>{formatAssignmentDate(event.date)}</span>
            </article>
          }) : <div style={{ padding: 24, color: '#64748b', fontSize: 12, textAlign: 'center' }}>Riwayat penugasan petugas belum tersedia dari data laporan.</div> : currentReports.length ? currentReports.map((report, index) => {
            const ticket = getTicket(report)
            const validated = activeTab === 'tervalidasi'
            const type = isSurveyReport(report) ? 'Survei' : 'Pengaduan'
            return <Link key={`${report.jenis_laporan}:${ticket}`} href="/dashboard/admin/validasi/laporan" onClick={() => setIsOpen(false)} style={{ display: 'block', padding: 10, borderBottom: '1px solid #f1f5f9', borderRadius: 8, color: '#0f172a', textDecoration: 'none' }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><strong style={{ minWidth: 0, overflow: 'hidden', fontSize: 12, textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{getLocation(report)}</strong><span style={{ flexShrink: 0, padding: '3px 7px', borderRadius: 999, background: validated ? '#ecfdf5' : '#fff7ed', color: validated ? '#047857' : '#c2410c', fontSize: 9, fontWeight: 800 }}>{validated ? 'TERVALIDASI' : 'BARU'}</span></span>
              <span style={{ display: 'block', marginTop: 4, color: '#64748b', fontSize: 11 }}>Tiket {ticket} · {getTypeLabel(report)} · {type}</span>
              <span style={{ display: 'block', marginTop: 3, color: '#94a3b8', fontSize: 10 }}>{[getAreaName(report.desa, 'nama_desa') || report.nama_desa || report.desa, getAreaName(report.kecamatan, 'nama_kecamatan') || report.nama_kecamatan || report.kecamatan].filter((value): value is string => typeof value === 'string' && Boolean(value)).join(', ') || 'Wilayah tidak tersedia'}</span>
            </Link>
          }) : <div style={{ padding: 24, color: '#64748b', fontSize: 12, textAlign: 'center' }}>Tidak ada laporan pada filter ini.</div>}
        </div>

        <Link href="/dashboard/admin/validasi/laporan" onClick={() => setIsOpen(false)} style={{ padding: '11px 14px', borderTop: '1px solid #e2e8f0', color: '#b91c1c', fontSize: 12, fontWeight: 750, textAlign: 'center', textDecoration: 'none' }}>Buka validasi laporan</Link>
      </section>}
    </div>
  )
}
