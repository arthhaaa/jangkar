import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { parsePointCoordinates, parseReportCoordinates } from '@/lib/geo-coordinates';
import { getAssignedPetugasIds } from '@/lib/petugas-assignments';
import { extractReportRows } from '@/lib/report-rows';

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
        const response = await apiClient.get('/survei-lapangan', {
          headers: { Authorization: `Bearer ${token}` }
        });
        return NextResponse.json(response.data);
      } catch (err: any) {
        console.error("Gagal ambil survei:", err.response?.data || err.message);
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
    const geolistrikDetails = new Map<string, any>(extractReportRows(geolistrikResponse)
      .filter((report: any) => report?.id != null)
      .map((report: any) => [String(report.id), report]));
    const publicGeolistrikFeatures = geolistrikMapResponse?.data?.features;
    const geolistrik = (Array.isArray(publicGeolistrikFeatures) ? publicGeolistrikFeatures : []).flatMap((feature: any) => {
      const properties = feature?.properties ?? {};
      const coordinates = feature?.geometry?.coordinates;
      if (!Array.isArray(coordinates) || coordinates.length < 2) return [];

      const isSurveyPoint = properties.kategori_geolistrik === 'titik_mata_air'
        || properties.jenis_laporan === 'survei_geolistrik';
      const id = properties.id ?? feature.id;
      const report = !isSurveyPoint && id != null ? geolistrikDetails.get(String(id)) : null;
      const merged = {
        ...properties,
        ...report,
        id: id == null ? undefined : String(id),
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

  } catch (error: any) {
    console.error("=== ERROR FATAL ===", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || error.message || 'Gagal mengambil data' },
      { status: error.response?.status || 500 },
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

    const laravelRes = await apiClient.post('/survei-lapangan', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${token}`
      }
    });

    return NextResponse.json(laravelRes.data);
  } catch (error: any) {
    console.error("Error POST Survei:", error.response?.data || error.message);
    const status = error.response?.status || 500;
    const backendMessage = String(error.response?.data?.message || '');
    const validationText = JSON.stringify(error.response?.data || {}).toLowerCase();
    const duplicateSurvey = status === 422
      && /sudah|pernah|duplicate|exists|terisi|unik|already|unique|has already been taken/i.test(validationText);
    return NextResponse.json(
      {
        message: duplicateSurvey
          ? 'Survei untuk laporan ini sudah dikirim oleh anggota tim. Silakan buka hasil survei, tidak perlu mengirim ulang.'
          : backendMessage || (status === 422 ? 'Data survei tidak dapat diterima. Periksa kembali isian atau pastikan anggota tim belum mengirim survei untuk laporan ini.' : 'Gagal menyimpan survei'),
        duplicate: duplicateSurvey,
        errors: error.response?.data?.errors,
      },
      { status }
    );
  }
}
