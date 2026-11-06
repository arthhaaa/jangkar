import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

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
    let endpoint = `/v1/laporan-kekeringan/${id}`;
    if (jenis === 'droping') endpoint = `/v1/laporan-droping-air/${id}`;
    if (jenis === 'geolistrik') endpoint = `/v1/laporan-geolistrik/${id}`;

    const response = await apiClient.get(endpoint, {
      headers: { Authorization: `Bearer ${token}` }
    });

    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error("Error Detail Laporan:", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil detail laporan' }, 
      { status: error.response?.status || 500 }
    );
  }
}