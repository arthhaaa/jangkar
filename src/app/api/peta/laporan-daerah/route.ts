import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { parseReportCoordinates } from '@/lib/geo-coordinates';
import { extractReportRows, isApiRecord, type ApiRecord } from '@/lib/report-rows';
import { collectReportPhotos } from '@/lib/report-photos';
import { toApiErrorInfo } from '@/lib/api-error-info';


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
    const parseFeatures = (value: unknown, jenis: string): ApiRecord[] => {
      if (!isApiRecord(value) || !Array.isArray(value.features)) return [];
      return value.features.flatMap((item): ApiRecord[] => {
        if (!isApiRecord(item)) return [];
        const geometry = isApiRecord(item.geometry) ? item.geometry : {};
        const coordinates = geometry.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length < 2) return [];
        const properties = isApiRecord(item.properties) ? item.properties : {};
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
      } catch (error) {
    const apiError = toApiErrorInfo(error);
        if (apiError.response?.status !== 401 && apiError.response?.status !== 403) {
          console.error(`Gagal mengambil detail ${endpoint}:`, apiError.response?.data || apiError.message);
        }
        return [];
      }
    };
    const [kekeringanRows, droppingRows, geolistrikRows] = await Promise.all([
      fetchReports('/laporan-kekeringan'),
      fetchReports('/laporan-droping-air'),
      fetchReports('/laporan-geolistrik'),
    ]);
    const byId = (rows: ApiRecord[]) => new Map(rows.map((report) => [String(report.id ?? report.id_laporan ?? report.laporan_id), report]));
    const mergeDetails = (features: ApiRecord[], reports: ApiRecord[]) => {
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
    const addRowsMissingFromMap = (features: ApiRecord[], rows: ApiRecord[], jenis: string) => {
      const knownIds = new Set(features.map((item) => String(item.id ?? item.id_laporan ?? item.laporan_id ?? '')));
      return rows.flatMap((report) => {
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
      ...geolistrikRows.flatMap((report) => {
        const coordinates = parseReportCoordinates(report);
        return coordinates ? [{ ...report, jenis_laporan: 'geolistrik', koordinat: coordinates }] : [];
      }),
    );

    const laporanDenganFoto = laporan.map((report) => {
      const fotos = collectReportPhotos(report);
      const normalizedReport = { ...report };
      delete normalizedReport.fotos;
      return fotos.length ? { ...normalizedReport, foto: fotos } : normalizedReport;
    });

    return NextResponse.json({ laporan: laporanDenganFoto });
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error('Gagal mengambil titik peta:', apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengambil data laporan peta' },
      { status: apiError.response?.status || 500 },
    );
  }
}
