export function getReportStatusLabel(statusRaw: unknown): string {
  const status = String(statusRaw ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['', 'sp01', 'menunggu', 'pending', 'menunggu_validasi', 'menunggu_verifikasi'].includes(status)) return 'Menunggu Validasi';
  if (['sp02', 'diproses', 'proses'].includes(status)) return 'Sedang Diproses';
  if (status === 'diterima_awal') return 'Menunggu Survei Petugas';
  if (status === 'dalam_survei') return 'Menunggu Validasi Hasil Survei';
  if (['diterima', 'disetujui', 'approved', 'sp03', 'selesai'].includes(status)) return 'Disetujui';
  if (['ditolak', 'rejected', 'sp04'].includes(status)) return 'Ditolak';
  return status ? status.replace(/_/g, ' ').replace(/\b\p{L}/gu, (letter) => letter.toUpperCase()) : 'Menunggu Validasi';
}
