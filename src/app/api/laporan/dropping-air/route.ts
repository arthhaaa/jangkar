import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { assertLinkedReportOwner } from '@/lib/linked-report-owner';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const token = (await cookies()).get('auth_token')?.value;

    if (!token) {
      return NextResponse.json({ message: 'Sesi login habis.' }, { status: 401 });
    }

    const linkedReportId = formData.get('laporan_kekeringan_id');
    if (linkedReportId) await assertLinkedReportOwner(String(linkedReportId), token);

    // apiClient sudah memakai baseURL /api/v1, jadi segmen v1 tidak diulang.
    const laravelRes = await apiClient.post('/laporan-droping-air', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${token}` 
      }
    });

    return NextResponse.json(laravelRes.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengirim laporan' },
      { status: apiError.status || apiError.response?.status || 500 }
    );
  }
}
