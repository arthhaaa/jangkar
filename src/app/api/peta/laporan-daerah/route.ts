import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';

export async function GET() {
  try {
    // Endpoint ini bersifat publik; semua role memakai sumber data peta yang sama.
    const response = await apiClient.get('/peta/laporan-daerah');
    const layers = response.data?.data?.layers || {};
    const parseFeatures = (collection: any, jenis: string) => {
      if (!Array.isArray(collection?.features)) return [];
      return collection.features.flatMap((feature: any) => {
        const coordinates = feature?.geometry?.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length < 2) return [];
        const properties = feature.properties || {};
        const sumberPelapor = properties.sumber_pelapor || properties.jenis_pelapor
          || properties.sumber_laporan;

        return [{
          ...properties,
          ...(sumberPelapor ? { sumber_pelapor: sumberPelapor } : {}),
          jenis_laporan: jenis,
          koordinat: coordinates,
        }];
      });
    };

    return NextResponse.json({ laporan: [
      ...parseFeatures(layers.kekeringan, 'kekeringan'),
      ...parseFeatures(layers.droping_air, 'droping'),
      ...parseFeatures(layers.titik_mata_air, 'geolistrik'),
    ] });
  } catch (error: any) {
    console.error('Gagal mengambil titik peta:', error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data laporan peta' },
      { status: error.response?.status || 500 },
    );
  }
}
