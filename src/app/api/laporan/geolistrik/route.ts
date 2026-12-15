import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import apiClient from '@/services/api-client';
import { assertLinkedReportOwner } from '@/lib/linked-report-owner';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) return NextResponse.json({ message: 'Sesi login habis.' }, { status: 401 });

    const linkedReportId = formData.get('laporan_kekeringan_id');
    if (linkedReportId) await assertLinkedReportOwner(String(linkedReportId), token);

    const response = await apiClient.post('/laporan-geolistrik', formData, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
    });
    return NextResponse.json(response.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error('Gagal mengirim pengajuan geolistrik:', apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.message || apiError.response?.data?.message || 'Gagal mengirim pengajuan geolistrik.' },
      { status: apiError.status || apiError.response?.status || 500 },
    );
  }
}
