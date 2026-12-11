import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { parseReportCoordinates } from '@/lib/geo-coordinates';
import { extractReportRows } from '@/lib/report-rows';
import { collectReportPhotos } from '@/lib/report-photos';

export async function GET() {
  try {
    // Endpoint ini bersifat publik; semua role memakai sumber data peta yang sama.
    const [response, geolistrikPointsResponse] = await Promise.all([
      apiClient.get('/peta/laporan-daerah'),
      apiClient.get('/peta/sebaran-mata-air').catch((error) => {
        console.error('Gagal memuat detail titik hasil survei Geolistrik:', error.response?.data || error.message);
        return null;
      }),
    ]);
    const layers = response.data?.data?.layers || {};
    const token = (await cookies()).get('auth_token')?.value;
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

    const laporan = [
      ...parseFeatures(layers.kekeringan, 'kekeringan'),
      ...parseFeatures(layers.droping_air, 'droping'),
    ];
    // Layer publik khusus ini menyertakan catatan, petugas, dan dokumentasi hasil survei.
    // Fallback ke layer agregat untuk menjaga titik tetap terlihat bila feed detail gagal.
    const titikGeolistrik = parseFeatures(geolistrikPointsResponse?.data || layers.titik_mata_air, 'geolistrik');

    // Ambil detail dan status terbaru untuk semua POV, termasuk guest. Jika
    // endpoint detail mewajibkan login, GeoJSON publik tetap menjadi fallback.
    const authHeaders = token ? { Authorization: `Bearer ${token}` } : undefined;
    const fetchReports = async (endpoint: string) => {
      try {
        const result = await apiClient.get(endpoint, authHeaders ? { headers: authHeaders } : undefined);
        return extractReportRows(result);
      } catch (error: any) {
        if (error.response?.status !== 401 && error.response?.status !== 403) {
          console.error(`Gagal mengambil detail ${endpoint}:`, error.response?.data || error.message);
        }
        return [];
      }
    };
    const [kekeringanRows, droppingRows, geolistrikRows] = await Promise.all([
      fetchReports('/laporan-kekeringan'),
      fetchReports('/laporan-droping-air'),
      fetchReports('/laporan-geolistrik'),
    ]);
    const byId = (rows: any[]) => new Map(rows.map((report) => [String(report.id ?? report.id_laporan ?? report.laporan_id), report]));
    const mergeDetails = (features: any[], reports: any[]) => {
      const details = byId(reports);
      return features.map((feature) => ({
        ...feature,
        ...details.get(String(feature.id ?? feature.id_laporan ?? feature.laporan_id)),
        jenis_laporan: feature.jenis_laporan,
        koordinat: feature.koordinat,
      }));
    };
    const kekeringanFeatures = laporan.filter((item) => item.jenis_laporan === 'kekeringan');
    const droppingFeatures = laporan.filter((item) => item.jenis_laporan === 'droping');
    const kekeringanGabungan = mergeDetails(kekeringanFeatures, kekeringanRows);
    const droppingGabungan = mergeDetails(droppingFeatures, droppingRows);
    const addRowsMissingFromMap = (features: any[], rows: any[], jenis: string) => {
      const knownIds = new Set(features.map((item) => String(item.id ?? item.id_laporan ?? item.laporan_id ?? '')));
      return rows.flatMap((report: any) => {
        const id = String(report.id ?? report.id_laporan ?? report.laporan_id ?? '');
        if (id && knownIds.has(id)) return [];
        const coordinates = parseReportCoordinates(report);
        return coordinates ? [{ ...report, jenis_laporan: jenis, koordinat: coordinates }] : [];
      });
    };
    laporan.splice(0, laporan.length,
      ...kekeringanGabungan,
      ...addRowsMissingFromMap(kekeringanGabungan, kekeringanRows, 'kekeringan'),
      ...droppingGabungan,
      ...addRowsMissingFromMap(droppingGabungan, droppingRows, 'droping'),
      ...titikGeolistrik,
      ...geolistrikRows.flatMap((report: any) => {
        const coordinates = parseReportCoordinates(report);
        return coordinates ? [{ ...report, jenis_laporan: 'geolistrik', koordinat: coordinates }] : [];
      }),
    );

    const laporanDenganFoto = laporan.map((report: any) => {
      const fotos = collectReportPhotos(report);
      const normalizedReport = { ...report };
      delete normalizedReport.fotos;
      return fotos.length ? { ...normalizedReport, foto: fotos } : normalizedReport;
    });

    return NextResponse.json({ laporan: laporanDenganFoto });
  } catch (error: any) {
    console.error('Gagal mengambil titik peta:', error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data laporan peta' },
      { status: error.response?.status || 500 },
    );
  }
}
