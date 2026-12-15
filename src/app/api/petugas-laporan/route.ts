import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { parsePointCoordinates, parseReportCoordinates } from '@/lib/geo-coordinates';
import { getAssignedPetugasIds } from '@/lib/petugas-assignments';
import { extractReportRows } from '@/lib/report-rows';
import { toApiErrorInfo } from '@/lib/api-error-info';


// ==========================================
// 1. METHOD GET (Ambil Data Peta & Cek Survei)
// ==========================================
export async function GET(req: Request) {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const cekSurvei = searchParams.get('cek_survei');

    // ✅ JIKA FRONTEND MINTA DAFTAR SURVEI
    if (cekSurvei === 'true') {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [lapangan, geolistrik] = await Promise.all([
          apiClient.get('/survei-lapangan', { headers }).catch(() => null),
          apiClient.get('/survei-geolistrik', { headers }).catch(() => null),
        ]);
        const rows = (value: any) => {
          const payload = value?.data;
          if (Array.isArray(payload?.data)) return payload.data;
          if (Array.isArray(payload)) return payload;
          if (Array.isArray(payload?.data?.data)) return payload.data.data;
          return [];
        };
        return NextResponse.json({ data: [
          ...rows(lapangan).map((survey: any) => ({ ...survey, jenis_laporan: survey.jenis_laporan || 'kekeringan' })),
          ...rows(geolistrik).map((survey: any) => ({ ...survey, jenis_laporan: 'geolistrik' })),
        ] });
      } catch (err) {
    const apiError = toApiErrorInfo(err);
        console.error("Gagal ambil survei:", apiError.response?.data || apiError.message);
        return NextResponse.json({ data: [] }); // Kembalikan array kosong jika error
      }
    }

    // Jika ada ?id=...
    if (id) {
      const jenis = searchParams.get('jenis_laporan') || searchParams.get('jenis') || 'kekeringan';
      const endpoint = jenis === 'geolistrik'
        ? `/laporan-geolistrik/${encodeURIComponent(id)}`
        : jenis === 'droping'
          ? `/laporan-droping-air/${encodeURIComponent(id)}`
          : `/laporan-kekeringan/${encodeURIComponent(id)}`;
      const response = await apiClient.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return NextResponse.json(response.data);
    }

    // Endpoint peta mengembalikan laporan yang memiliki geometri sebagai GeoJSON.
    const authHeaders = { Authorization: `Bearer ${token}` };
    const [response, geolistrikMapResponse, kekeringanResponse, droppingResponse, geolistrikResponse] = await Promise.all([
      apiClient.get('/peta/laporan-daerah'),
      apiClient.get('/peta/sebaran-mata-air').catch((error) => {
        console.error('Gagal memuat sebaran laporan dan hasil survei geolistrik:', error.response?.data || error.message);
        return null;
      }),
      apiClient.get('/laporan-kekeringan', { headers: authHeaders }).catch((error) => {
        console.error('Gagal memuat detail penugasan kekeringan:', error.response?.data || error.message);
        return null;
      }),
      apiClient.get('/laporan-droping-air', { headers: authHeaders }).catch((error) => {
        console.error('Gagal memuat detail penugasan dropping:', error.response?.data || error.message);
        return null;
      }),
      apiClient.get('/laporan-geolistrik', { headers: authHeaders }).catch((error) => {
        console.error('Gagal memuat detail penugasan geolistrik:', error.response?.data || error.message);
        return null;
      }),
    ]);
    const layers = response.data?.data?.layers || {};
    const reportsById = (apiResponse: any) => new Map<string, any>(
      extractReportRows(apiResponse)
        .filter((item: any) => item?.id != null || item?.id_laporan != null)
        .map((item: any) => [String(item.id ?? item.id_laporan), item]),
    );
    const kekeringanById = reportsById(kekeringanResponse);
    const droppingById = reportsById(droppingResponse);
    const parseFeatures = (collection: any, jenis: string) => {
      if (!Array.isArray(collection?.features)) return [];
      return collection.features.flatMap((feature: any) => {
        const coordinates = feature?.geometry?.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length < 2) return [];
        const properties = feature.properties || {};
        const id = properties.id ?? properties.id_laporan ?? properties.laporan_id ?? feature.id;
        return [{
          ...properties,
          ...(id != null ? { id: String(id) } : {}),
          jenis_laporan: jenis,
          koordinat: coordinates,
        }];
      });
    };

    // Daftar laporan pada endpoint ini telah difilter backend untuk akun petugas.
    // Keanggotaan daftar lebih tepercaya daripada membandingkan ID yang mungkin dimasking.
    const mergeAssignments = (features: any[], reports: Map<string, any>) => features.map((feature: any) => {
      const report = reports.get(String(feature.id ?? feature.id_laporan));
      const merged = {
        ...feature,
        ...report,
        is_tugas_petugas: Boolean(report),
        jenis_laporan: feature.jenis_laporan,
        koordinat: feature.koordinat,
        petugas_ids: report?.petugas_ids ?? report?.assigned_petugas_ids ?? report?.petugas_ditugaskan_ids ?? report?.petugas ?? feature.petugas_ids,
        assigned_petugas_ids: report?.assigned_petugas_ids ?? feature.assigned_petugas_ids,
        petugas_ditugaskan_ids: report?.petugas_ditugaskan_ids ?? feature.petugas_ditugaskan_ids,
        petugas: report?.petugas ?? feature.petugas,
      };
      const assignedIds = getAssignedPetugasIds(merged);
      return assignedIds.length ? { ...merged, petugas_ids: assignedIds } : merged;
    });
    const kekeringan = mergeAssignments(parseFeatures(layers.kekeringan, 'kekeringan'), kekeringanById);
    const droping = mergeAssignments(parseFeatures(layers.droping_air, 'droping'), droppingById);
    const geolistrikDetails = new Map<string, any>();
    extractReportRows(geolistrikResponse).forEach((report: any) => {
      [report.id, report.id_laporan_geolistrik, report.laporan_id_geolistrik, report.id_laporan, report.laporan_id]
        .filter((id: any) => id != null)
        .forEach((id: any) => geolistrikDetails.set(String(id), report));
    });
    const publicGeolistrikFeatures = geolistrikMapResponse?.data?.features;
    const geolistrik = (Array.isArray(publicGeolistrikFeatures) ? publicGeolistrikFeatures : []).flatMap((feature: any) => {
      const properties = feature?.properties ?? {};
      const coordinates = feature?.geometry?.coordinates;
      if (!Array.isArray(coordinates) || coordinates.length < 2) return [];

      const isSurveyPoint = properties.kategori_geolistrik === 'titik_mata_air'
        || properties.jenis_laporan === 'survei_geolistrik';
      const mapFeatureId = properties.id ?? feature.id;
      const report = !isSurveyPoint
        ? [properties.id_laporan_geolistrik, properties.laporan_id_geolistrik, properties.id_laporan, properties.laporan_id, mapFeatureId]
          .filter((id: any) => id != null)
          .map((id: any) => geolistrikDetails.get(String(id)))
          .find(Boolean) ?? null
        : null;
      const reportIdCandidates = [
        report?.id_laporan_geolistrik,
        report?.laporan_id_geolistrik,
        report?.id_laporan,
        report?.laporan_id,
        report?.id,
        properties.id_laporan_geolistrik,
        properties.laporan_id_geolistrik,
        properties.id_laporan,
        properties.laporan_id,
        mapFeatureId,
      ];
      const canonicalReportId = reportIdCandidates.find((value: any) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value));
      const id = isSurveyPoint ? mapFeatureId : canonicalReportId ?? report?.id ?? mapFeatureId;
      const merged = {
        ...properties,
        ...report,
        id: id == null ? undefined : String(id),
        ...(!isSurveyPoint && id != null ? { id_laporan_geolistrik: String(id) } : {}),
        alamat_lokasi: properties.alamat_lokasi
          ?? (isSurveyPoint ? `Titik hasil survei${properties.desa ? ` · ${properties.desa}` : ''}` : undefined),
        nama_pelapor: properties.nama_pelapor ?? properties.pemohon ?? properties.nama,
        nama_petugas_survei: properties.nama_petugas ?? properties.nama_petugas_survei,
        status_laporan: isSurveyPoint ? 'selesai' : properties.status_laporan ?? properties.status,
        status_efektif: isSurveyPoint ? 'selesai' : properties.status_efektif ?? properties.status,
        jenis_laporan: 'geolistrik',
        is_hasil_survei_geolistrik: isSurveyPoint,
        is_sudah_disurvei: isSurveyPoint || Boolean(report?.latest_survei || report?.latestSurvei || report?.surveis?.length),
        is_tugas_petugas: !isSurveyPoint && Boolean(report),
        koordinat: coordinates,
      };
      const assignedIds = getAssignedPetugasIds(merged);
      return [assignedIds.length ? { ...merged, petugas_ids: assignedIds } : merged];
    });

    // Laporan lama yang belum masuk layer publik tetap ditampilkan jika memang ditugaskan.
    const publicReportIds = new Set(geolistrik.filter((item: any) => !item.is_hasil_survei_geolistrik).map((item: any) => String(item.id)));
    const assignedGeolistrikFallback = extractReportRows(geolistrikResponse).flatMap((report: any) => {
      const coordinates = parseReportCoordinates(report);
      if (!coordinates || publicReportIds.has(String(report.id))) return [];
      const merged = {
        ...report,
        is_tugas_petugas: true,
        jenis_laporan: 'geolistrik',
        koordinat: coordinates,
        petugas_ids: report.petugas_ids ?? report.assigned_petugas_ids ?? report.petugas_ditugaskan_ids ?? report.petugas,
        assigned_petugas_ids: report.assigned_petugas_ids,
        petugas_ditugaskan_ids: report.petugas_ditugaskan_ids,
      };
      const assignedIds = getAssignedPetugasIds(merged);
      return [assignedIds.length ? { ...merged, petugas_ids: assignedIds } : merged];
    });
    geolistrik.push(...assignedGeolistrikFallback);

    return NextResponse.json({
      kekeringan,
      droping,
      geolistrik,
    });

  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("=== ERROR FATAL ===", apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.response?.data?.message || apiError.message || 'Gagal mengambil data' },
      { status: apiError.response?.status || 500 },
    );
  }
}

// ==========================================
// 2. METHOD POST (Simpan Hasil Survei Petugas)
// ==========================================
export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const token = (await cookies()).get('auth_token')?.value;

    if (!token) return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });

    const jenisLaporan = String(formData.get('jenis_laporan') || 'kekeringan');
    const isGeolistrik = jenisLaporan === 'geolistrik';
    const laporanId = formData.get('id_laporan');
    let endpoint = '/survei-lapangan';
    let payload = formData;
    if (isGeolistrik) {
      const ticket = String(formData.get('nomor_tiket') || '').trim();
      let reportId = '';
      if (ticket) {
        try {
          const detailResponse = await apiClient.get(`/laporan-geolistrik/${encodeURIComponent(ticket)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const detail = detailResponse.data?.data?.data ?? detailResponse.data?.data ?? detailResponse.data;
          reportId = String(detail?.id ?? detail?.id_laporan_geolistrik ?? detail?.laporan_id_geolistrik ?? detail?.laporan?.id ?? '');
        } catch {
          // Detail dengan nomor tiket tidak ditemukan; fallback ke endpoint daftar.
        }
      }
      if (!reportId && ticket) {
        try {
          const reportList = await apiClient.get('/laporan-geolistrik', {
            params: { nomor_tiket: ticket },
            headers: { Authorization: `Bearer ${token}` },
          });
          const rows = extractReportRows(reportList.data);
          const matchingReport = rows.find((report: any) => String(report.nomor_tiket ?? report.no_tiket ?? report.nomor_referensi ?? '') === ticket) ?? rows[0];
          reportId = String(matchingReport?.id ?? matchingReport?.id_laporan_geolistrik ?? matchingReport?.laporan_id_geolistrik ?? matchingReport?.id_laporan ?? matchingReport?.laporan_id ?? '');
        } catch (error) {
    const apiError = toApiErrorInfo(error);
          console.error('Gagal mencari laporan geolistrik berdasarkan nomor tiket:', apiError.response?.data || apiError.message);
        }
      }
      reportId = reportId || String(laporanId || '');
      if (!reportId) return NextResponse.json({ message: 'ID Masking atau nomor tiket laporan Geolistrik tidak ditemukan.' }, { status: 422 });
      endpoint = `/laporan-geolistrik/${encodeURIComponent(reportId)}/survei`;
      payload = new FormData();
      const tanggalSurvei = formData.get('tanggal_survei');
      const catatanHasil = formData.get('catatan_hasil');
      const dokumentasi = formData.get('dokumentasi');
      if (tanggalSurvei) payload.append('tanggal_survei', String(tanggalSurvei));
      if (catatanHasil) payload.append('catatan_hasil', String(catatanHasil));
      if (dokumentasi instanceof File && dokumentasi.size > 0) payload.append('dokumentasi', dokumentasi);
    }

    const laravelRes = await apiClient.post(endpoint, payload, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${token}`
      }
    });

    return NextResponse.json(laravelRes.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("Error POST Survei:", apiError.response?.data || apiError.message);
    const status = apiError.response?.status || 500;
    const backendMessage = String(apiError.response?.data?.message || '');
    const validationText = JSON.stringify(apiError.response?.data || {}).toLowerCase();
    const duplicateSurvey = status === 422
      && /sudah|pernah|duplicate|exists|terisi|unik|already|unique|has already been taken/i.test(validationText);
    return NextResponse.json(
      {
        message: duplicateSurvey
          ? 'Survei untuk laporan ini sudah dikirim oleh anggota tim. Silakan buka hasil survei, tidak perlu mengirim ulang.'
          : backendMessage || (status === 422 ? 'Data survei tidak dapat diterima. Periksa kembali isian atau pastikan anggota tim belum mengirim survei untuk laporan ini.' : 'Gagal menyimpan survei'),
        duplicate: duplicateSurvey,
        errors: apiError.response?.data?.errors,
      },
      { status }
    );
  }
}
