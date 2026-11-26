import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function GET(req: Request) {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    // Ambil geometri peta dan record laporan supaya ID, status, foto, dan data pelapor
    // tersedia untuk detail validasi serta pengiriman tugas petugas.
    const authHeaders = { Authorization: `Bearer ${token}` };
    const [response, kekeringanResponse, droppingResponse, geolistrikResponse] = await Promise.all([
      apiClient.get('/peta/laporan-daerah'),
      apiClient.get('/laporan-kekeringan', { headers: authHeaders }).catch((error) => {
        console.error('Gagal memuat detail laporan kekeringan:', error.response?.data || error.message);
        return null;
      }),
      apiClient.get('/laporan-droping-air', { headers: authHeaders }).catch((error) => {
        console.error('Gagal memuat detail laporan dropping:', error.response?.data || error.message);
        return null;
      }),
      apiClient.get('/laporan-geolistrik', { headers: authHeaders }).catch((error) => {
        console.error('Gagal memuat detail laporan geolistrik:', error.response?.data || error.message);
        return null;
      }),
    ]);
    const layers = response.data?.data?.layers || {};
    const reportsById = (apiResponse: any) => {
      const payload = apiResponse?.data?.data ?? apiResponse?.data;
      const reports = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
      return new Map<string, any>(reports.map((item: any) => [String(item.id ?? item.id_laporan), item]));
    };
    const parseFeatures = (collection: any, jenis: string) => {
      if (!Array.isArray(collection?.features)) return [];
      return collection.features.flatMap((feature: any) => {
        const coordinates = feature?.geometry?.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length < 2) return [];
        const properties = feature.properties || {};
        const id = properties.id ?? properties.id_laporan ?? properties.laporan_id ?? feature.id;
        return [{ ...properties, ...(id != null ? { id: String(id) } : {}), jenis_laporan: jenis, koordinat: coordinates }];
      });
    };
    const mergeReports = (features: any[], reports: Map<string, any>) => features.map((feature) => {
      const report = reports.get(String(feature.id ?? feature.id_laporan ?? feature.laporan_id));
      return { ...report, ...feature, id: String(report?.id ?? report?.id_laporan ?? feature.id ?? feature.id_laporan ?? '') };
    });

    return NextResponse.json({
      kekeringan: mergeReports(parseFeatures(layers.kekeringan, 'kekeringan'), reportsById(kekeringanResponse)),
      droping: mergeReports(parseFeatures(layers.droping_air, 'droping'), reportsById(droppingResponse)),
      geolistrik: mergeReports(parseFeatures(layers.titik_mata_air, 'geolistrik'), reportsById(geolistrikResponse)),
    });
  } catch (error: any) {
    console.error("Error fetching admin data:", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data' }, 
      { status: error.response?.status || 500 }
    );
  }
}
