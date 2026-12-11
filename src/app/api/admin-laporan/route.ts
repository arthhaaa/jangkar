import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { parsePointCoordinates, parseReportCoordinates } from '@/lib/geo-coordinates';
import { extractReportRows } from '@/lib/report-rows';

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
    const reportRows = (apiResponse: any) => extractReportRows(apiResponse);
    const reportsById = (reports: any[]) => new Map<string, any>(
      reports
        .filter((item: any) => item?.id != null || item?.id_laporan != null || item?.laporan_id != null)
        .map((item: any) => [String(item.id ?? item.id_laporan ?? item.laporan_id), item]),
    );
    const parseFeatures = (collection: any, jenis: string) => {
      if (!Array.isArray(collection?.features)) return [];
      return collection.features.flatMap((feature: any) => {
        const properties = feature.properties || {};
        const id = properties.id ?? properties.id_laporan ?? properties.laporan_id ?? feature.id;
        const coordinates = parsePointCoordinates(feature?.geometry) || parseReportCoordinates(properties);
        if (!coordinates) return [];
        return [{ ...properties, ...(id != null ? { id: String(id) } : {}), jenis_laporan: jenis, koordinat: coordinates }];
      });
    };
    const mergeReports = (features: any[], reports: Map<string, any>) => features.map((feature) => {
      const report = reports.get(String(feature.id ?? feature.id_laporan ?? feature.laporan_id));
      return {
        ...feature,
        ...report,
        jenis_laporan: feature.jenis_laporan,
        koordinat: feature.koordinat,
        id: String(report?.id ?? report?.id_laporan ?? report?.laporan_id ?? feature.id ?? feature.id_laporan ?? ''),
      };
    });

    const addReportsMissingFromMap = (features: any[], reports: any[], jenis: string) => {
      const knownIds = new Set(features.map((item) => String(item.id ?? item.id_laporan ?? item.laporan_id ?? '')).filter(Boolean));
      return reports.flatMap((report: any) => {
        const id = report?.id ?? report?.id_laporan ?? report?.laporan_id;
        const key = id == null ? '' : String(id);
        if (key && knownIds.has(key)) return [];
        const coordinates = parseReportCoordinates(report);
        if (!coordinates) return [];
        return [{ ...report, ...(key ? { id: key } : {}), jenis_laporan: jenis, koordinat: coordinates }];
      });
    };

    const kekeringanRows = reportRows(kekeringanResponse);
    const droppingRows = reportRows(droppingResponse);
    const kekeringanFeatures = mergeReports(parseFeatures(layers.kekeringan, 'kekeringan'), reportsById(kekeringanRows));
    const droppingFeatures = mergeReports(parseFeatures(layers.droping_air, 'droping'), reportsById(droppingRows));

    const geolistrikReports = extractReportRows(geolistrikResponse).flatMap((report: any) => {
      const coordinates = parseReportCoordinates(report);
      if (!coordinates) return [];
      return [{ ...report, jenis_laporan: 'geolistrik', koordinat: coordinates }];
    });

    return NextResponse.json({
      kekeringan: [...kekeringanFeatures, ...addReportsMissingFromMap(kekeringanFeatures, kekeringanRows, 'kekeringan')],
      droping: [...droppingFeatures, ...addReportsMissingFromMap(droppingFeatures, droppingRows, 'droping')],
      // Titik mata air adalah indikator sumber air, bukan laporan/pengajuan geolistrik.
      geolistrik: geolistrikReports,
    });
  } catch (error: any) {
    console.error("Error fetching admin data:", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data' }, 
      { status: error.response?.status || 500 }
    );
  }
}
