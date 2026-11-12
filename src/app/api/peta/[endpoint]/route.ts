import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function GET(
  req: Request, 
  { params }: { params: Promise<{ endpoint: string }> }
) {
  try {
    const resolvedParams = await params;
    const endpoint = resolvedParams.endpoint; // Ambil 'poligon-kecamatan' atau 'poligon-desa'

    // Ambil token jika ada (untuk menghindari 401 dari Laravel)
    const token = (await cookies()).get('auth_token')?.value;
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    // Tembak backend Laravel
    const response = await apiClient.get(`/v1/peta/${endpoint}`, { headers });

    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error(`Error API Peta [${(await params).endpoint}]:`, error.response?.data || error.message);
    
    // ✅ JIKA ERROR 401 (Butuh Login), KEMBALIKAN GEOJSON KOSONG AGAR PETA TETAP MUNCUL
    if (error.response?.status === 401) {
      return NextResponse.json({ type: 'FeatureCollection', features: [] }, { status: 200 });
    }

    // Jika error 500 atau 404
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data' }, 
      { status: error.response?.status || 500 }
    );
  }
}