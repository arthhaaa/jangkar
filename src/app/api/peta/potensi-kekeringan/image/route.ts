import { NextRequest, NextResponse } from 'next/server';
import apiClient from '@/services/api-client';

export async function GET(request: NextRequest) {
  try {
    let kode = request.nextUrl.searchParams.get('kode');
    if (!kode) {
      const metadata = await apiClient.get('/analisis-potensi-kekeringan');
      kode = metadata.data?.data?.kode || 'potensi-kekeringan-jember';
    }
    const resolvedKode = kode || 'potensi-kekeringan-jember';
    const response = await apiClient.get(`/analisis-potensi-kekeringan/${encodeURIComponent(resolvedKode)}/image`, {
      responseType: 'arraybuffer',
    });

    const contentType = typeof response.headers['content-type'] === 'string'
      ? response.headers['content-type']
      : 'image/png';

    return new NextResponse(response.data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (error: any) {
    console.error('Gagal mengambil gambar potensi kekeringan:', error?.message);
    return NextResponse.json({ success: false, message: 'Gambar overlay tidak ditemukan.' }, { status: 404 });
  }
}
