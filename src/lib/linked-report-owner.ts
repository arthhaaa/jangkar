import apiClient from '@/services/api-client';

function unwrap(value: any): any {
  return value?.data?.data ?? value?.data ?? value;
}

export async function assertLinkedReportOwner(reportId: string, token: string) {
  const [userResponse, reportResponse] = await Promise.all([
    apiClient.get('/me', { headers: { Authorization: `Bearer ${token}` } }),
    apiClient.get(`/laporan-kekeringan/${encodeURIComponent(reportId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  ]);
  const currentUser = unwrap(userResponse.data)?.user ?? unwrap(userResponse.data)?.profile ?? unwrap(userResponse.data);
  const reportPayload = unwrap(reportResponse.data);
  const report = reportPayload?.laporan ?? reportPayload?.report ?? reportPayload;
  const owner = report?.pelapor ?? report?.user ?? report?.warga ?? {};
  const userId = currentUser?.id ?? currentUser?.id_user ?? currentUser?.user_id;
  const ownerId = report?.id_user ?? report?.id_pelapor ?? report?.user_id
    ?? owner?.id ?? owner?.id_user ?? owner?.user_id;

  if (userId == null || ownerId == null) {
    const error: any = new Error('Kepemilikan titik laporan belum dapat diverifikasi. Pengajuan lanjutan tidak dapat dikirim.');
    error.status = 403;
    throw error;
  }
  if (String(userId) !== String(ownerId)) {
    const error: any = new Error('Akun ini bukan pemilik laporan. Hanya pemilik yang dapat mengajukan dari titik ini.');
    error.status = 403;
    throw error;
  }
}
