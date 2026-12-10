import { NextRequest, NextResponse } from 'next/server';
import apiClient from '@/services/api-client';

export async function GET(request: NextRequest) {
  const kode = request.nextUrl.searchParams.get('kode') || 'potensi-kekeringan-jember';

  try {
    const response = await apiClient.get(`/analisis-potensi-kekeringan/${encodeURIComponent(kode)}/image`, {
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
