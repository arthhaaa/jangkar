import apiClient from '@/services/api-client';

type ApiRecord = Record<string, unknown>;

function asRecord(value: unknown): ApiRecord {
  return typeof value === 'object' && value !== null ? value as ApiRecord : {};
}

function unwrap(value: unknown): ApiRecord {
  const outer = asRecord(value);
  const data = asRecord(outer.data);
  return asRecord(data.data ?? outer.data ?? value);
}

export async function assertLinkedReportOwner(reportId: string, token: string) {
  const [userResponse, reportResponse] = await Promise.all([
    apiClient.get('/me', { headers: { Authorization: `Bearer ${token}` } }),
    apiClient.get(`/laporan-kekeringan/${encodeURIComponent(reportId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  ]);
  const userPayload = unwrap(userResponse.data);
  const currentUser = asRecord(userPayload.user ?? userPayload.profile ?? userPayload);
  const reportPayload = unwrap(reportResponse.data);
  const report = asRecord(reportPayload.laporan ?? reportPayload.report ?? reportPayload);
  const owner = asRecord(report.pelapor ?? report.user ?? report.warga);
  const userId = currentUser.id ?? currentUser.id_user ?? currentUser.user_id;
  const ownerId = report.id_user ?? report.id_pelapor ?? report.user_id
    ?? owner.id ?? owner.id_user ?? owner.user_id;

  if (userId == null || ownerId == null) {
    const error = Object.assign(new Error('Kepemilikan titik laporan belum dapat diverifikasi. Pengajuan lanjutan tidak dapat dikirim.'), { status: 403 });
    throw error;
  }
  if (String(userId) !== String(ownerId)) {
    const error = Object.assign(new Error('Akun ini bukan pemilik laporan. Hanya pemilik yang dapat mengajukan dari titik ini.'), { status: 403 });
    throw error;
  }
}
