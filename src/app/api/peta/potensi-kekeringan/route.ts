import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { ENDPOINTS } from '@/services/endpoint';

export async function GET() {
  try {
    const response = await apiClient.get(ENDPOINTS.ANALISIS_POTENSI_KEKERINGAN);
    const payload = response.data?.data ?? null;

    if (!payload) {
      return NextResponse.json(
        { success: false, message: 'Data analisis potensi kekeringan tidak tersedia.', data: null },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: response.data?.message || 'Data analisis potensi kekeringan berhasil dimuat.',
      data: {
        ...payload,
        image_url: `/api/peta/potensi-kekeringan/image?kode=${encodeURIComponent(payload.kode)}`,
      },
    });
  } catch (error: any) {
    console.error('Gagal mengambil analisis potensi kekeringan:', error?.response?.data || error?.message);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat layer analisis potensi kekeringan.', data: null },
      { status: error?.response?.status || 500 }
    );
  }
}
