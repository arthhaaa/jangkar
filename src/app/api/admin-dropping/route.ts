import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import apiClient from '@/services/api-client';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET() {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });

    // apiClient baseURL sudah memuat /api/v1.
    const response = await apiClient.get('/laporan-droping-air', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const payload = response.data?.data ?? response.data;
    const pengajuan = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload)
        ? payload
        : [];

    return NextResponse.json({ pengajuan });
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error('Gagal mengambil pengajuan dropping:', apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengambil pengajuan dropping air' },
      { status: apiError.response?.status || 500 },
    );
  }
}
