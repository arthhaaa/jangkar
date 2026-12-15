export type ApprovedDroughtReport = {
  id: string
  ticket: string
  coordinates: [number, number]
  villageId: string
  village: string
  district: string
  address: string
  ownerId: string
}

type ReportRecord = Record<string, unknown> & {
  desa?: string | number | Record<string, unknown>;
  feedbacks?: Record<string, unknown>[];
  feedback_terakhir?: Record<string, unknown>;
  latest_feedback?: Record<string, unknown>;
  lokasi?: { coordinates?: unknown };
  koordinat_lokasi?: { coordinates?: unknown };
};

function asReportRecord(value: unknown): ReportRecord | null {
  return typeof value === 'object' && value !== null ? value as ReportRecord : null;
}

export async function loadApprovedDroughtReport(id: string): Promise<ApprovedDroughtReport> {
  const response = await fetch('/api/peta/laporan-daerah', {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  if (!response.ok) throw new Error('Laporan kekeringan tidak dapat dimuat.')
  const payload: unknown = await response.json()
  const payloadRecord = asReportRecord(payload)
  const reports = Array.isArray(payloadRecord?.laporan)
    ? payloadRecord.laporan.map(asReportRecord).filter((item): item is ReportRecord => item !== null)
    : []
  const report = reports.find((item) =>
    String(item.id ?? item.id_laporan ?? item.laporan_id) === String(id)
    && item.jenis_laporan === 'kekeringan')
  if (!report) throw new Error('Laporan kekeringan tidak ditemukan.')

  const [detailResponse, userResponse] = await Promise.all([
    fetch(`/api/detail-laporan?id=${encodeURIComponent(id)}&jenis=kekeringan`, { cache: 'no-store' }),
    fetch('/api/auth/me', { cache: 'no-store' }),
  ]);
  if (!detailResponse.ok || !userResponse.ok) {
    throw new Error('Kepemilikan titik laporan belum dapat diverifikasi. Login ulang lalu coba kembali.');
  }
  const [detailPayload, userPayload] = await Promise.all([detailResponse.json(), userResponse.json()]);
  const details = detailPayload?.data?.data ?? detailPayload?.data ?? detailPayload;
  const detailedReport = details?.laporan ?? details?.report ?? details;
  const user = userPayload?.data?.user ?? userPayload?.data?.profile ?? userPayload?.data ?? userPayload?.user ?? userPayload;
  const owner = detailedReport?.pelapor ?? detailedReport?.user ?? detailedReport?.warga ?? {};
  const ownerId = detailedReport?.id_user ?? detailedReport?.id_pelapor ?? detailedReport?.user_id
    ?? owner?.id ?? owner?.id_user ?? owner?.user_id
    ?? report.id_user ?? report.id_pelapor ?? report.user_id;
  const currentUserId = user?.id ?? user?.id_user ?? user?.user_id;
  if (ownerId == null || currentUserId == null) {
    throw new Error('Kepemilikan titik laporan belum dapat diverifikasi. Pengajuan lanjutan tidak dapat dilakukan.');
  }
  if (String(ownerId) !== String(currentUserId)) {
    throw new Error('Akun ini bukan pemilik laporan. Hanya pemilik yang dapat mengajukan dari titik ini.');
  }

  const latestFeedback = Array.isArray(report.feedbacks) ? report.feedbacks[0] : report.feedback_terakhir ?? report.latest_feedback
  const status = String(report.status_efektif || report.status_laporan || report.status_pengaduan || report.status
    || latestFeedback?.status_efektif || latestFeedback?.status_pengaduan || latestFeedback?.status || latestFeedback?.jenis_feedback || '').toLowerCase()
  if (!['diterima', 'disetujui', 'selesai', 'sp03', 'approved'].includes(status)) {
    throw new Error('Tindak lanjut hanya dapat diajukan setelah laporan kekeringan disetujui admin.')
  }

  const point = report.koordinat
    ?? report.lokasi?.coordinates
    ?? report.koordinat_lokasi?.coordinates
  if (!Array.isArray(point) || point.length < 2) throw new Error('Lokasi laporan kekeringan belum tersedia.')
  const longitude = Number(point[0])
  const latitude = Number(point[1])
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error('Koordinat laporan tidak valid.')

  const villageValue = typeof report.desa === 'object' ? report.desa?.nama_desa || report.desa?.nama : report.desa
  const village = String(report.nama_desa ?? villageValue ?? '-')
  let villageId = String(report.id_desa ?? report.desa_id ?? (typeof report.desa === 'object' ? report.desa?.id_desa ?? report.desa?.id : '') ?? '')
  if (!villageId) {
    try {
      const resolved = await fetch(`/api/proxy/wilayah/resolve?lat=${latitude}&lng=${longitude}`)
      if (resolved.ok) {
        const data = await resolved.json()
        const area = data?.data || data
        villageId = String(area?.id_desa || area?.desa_id || '')
      }
    } catch { /* Keep the report location and let the form show its normal validation message. */ }
  }
  return {
    id: String(report.id ?? report.id_laporan ?? report.laporan_id),
    ticket: String(report.nomor_tiket ?? report.no_tiket ?? report.id ?? report.id_laporan),
    coordinates: [latitude, longitude],
    villageId,
    village,
    district: String(report.nama_kecamatan ?? report.kecamatan ?? '-'),
    address: String(report.alamat ?? report.alamat_lokasi ?? village),
    ownerId: String(ownerId),
  }
}
