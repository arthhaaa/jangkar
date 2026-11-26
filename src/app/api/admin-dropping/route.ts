import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import apiClient from '@/services/api-client';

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
  } catch (error: any) {
    console.error('Gagal mengambil pengajuan dropping:', error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil pengajuan dropping air' },
      { status: error.response?.status || 500 },
    );
  }
}
