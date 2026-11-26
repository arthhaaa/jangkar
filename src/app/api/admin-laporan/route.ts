import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function GET(req: Request) {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    // Sumber geometri yang sama dengan halaman peta pada role lain.
    const response = await apiClient.get('/peta/laporan-daerah');
    const layers = response.data?.data?.layers || {};
    const parseFeatures = (collection: any, jenis: string) => {
      if (!Array.isArray(collection?.features)) return [];
      return collection.features.flatMap((feature: any) => {
        const coordinates = feature?.geometry?.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length < 2) return [];
        return [{ ...(feature.properties || {}), jenis_laporan: jenis, koordinat: coordinates }];
      });
    };

    return NextResponse.json({
      kekeringan: parseFeatures(layers.kekeringan, 'kekeringan'),
      droping: parseFeatures(layers.droping_air, 'droping'),
      geolistrik: parseFeatures(layers.titik_mata_air, 'geolistrik'),
    });
  } catch (error: any) {
    console.error("Error fetching admin data:", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data' }, 
      { status: error.response?.status || 500 }
    );
  }
}
