import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const jenis = searchParams.get('jenis') || 'kekeringan';

    if (!id) {
      return NextResponse.json({ message: 'ID Laporan wajib dikirim' }, { status: 400 });
    }

    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    // Sesuaikan endpoint ini dengan Swagger Laravel Anda
    let endpoint = `/laporan-kekeringan/${id}`;
    if (jenis === 'droping') endpoint = `/laporan-droping-air/${id}`;
    if (jenis === 'geolistrik') endpoint = `/laporan-geolistrik/${id}`;

    const response = await apiClient.get(endpoint, {
      headers: { Authorization: `Bearer ${token}` }
    });

    return NextResponse.json(response.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("Error Detail Laporan:", apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengambil detail laporan' },
      { status: apiError.response?.status || 500 }
    );
  }
}
