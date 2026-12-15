import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    
    const jenis_laporan = formData.get('jenis_laporan') as string;
    const laporan_id = formData.get('laporan_id') as string;
    const jenis_feedback = formData.get('jenis_feedback') as string;
    const tahap_feedback = formData.get('tahap_feedback') as string | null;
    const status_berdasarkan_survei = formData.get('status_berdasarkan_survei') as string | null;
    const pesan_feedback = formData.get('pesan_feedback') as string;
    const volume_air = formData.get('volume_air') as string | null;
    const rawPetugasIds = formData.get('petugas_ids');
    let petugasIds = formData.getAll('petugas_ids[]').map(String).filter(Boolean);
    if (typeof rawPetugasIds === 'string') {
      try {
        const parsed = JSON.parse(rawPetugasIds);
        if (Array.isArray(parsed)) petugasIds = parsed.map(String).filter(Boolean);
      } catch {
        petugasIds = rawPetugasIds.split(',').map((id) => id.trim()).filter(Boolean);
      }
    }
    
    // ✅ Ambil file (jika ada)
    const surat_tugas = formData.get('surat_tugas') as File | null;

    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    const perluPenugasan = jenis_laporan === 'droping'
      || (jenis_laporan === 'kekeringan' && tahap_feedback !== 'keputusan_akhir');
    if (jenis_laporan === 'droping' && jenis_feedback === 'diterima') {
      const volume = volume_air == null || volume_air.trim() === '' ? NaN : Number(volume_air);
      if (!Number.isSafeInteger(volume) || volume <= 0) {
        return NextResponse.json({ message: 'Masukkan volume air yang akan dikirim dalam liter, lebih dari 0.' }, { status: 400 });
      }
    }
    if (jenis_feedback === 'diterima' && perluPenugasan && (petugasIds.length < 2 || petugasIds.length > 5)) {
      return NextResponse.json({ message: 'Pilih 2 sampai 5 petugas untuk laporan yang disetujui.' }, { status: 400 });
    }

    // Tentukan endpoint backend Laravel
    let endpoint = '';
    const safeLaporanId = encodeURIComponent(laporan_id);
    if (jenis_laporan === 'kekeringan') endpoint = `/laporan-kekeringan/${safeLaporanId}/feedback`;
    else if (jenis_laporan === 'droping') endpoint = `/laporan-droping-air/${safeLaporanId}/feedback`;
    else if (jenis_laporan === 'geolistrik') endpoint = `/laporan-geolistrik/${safeLaporanId}/feedback`;
    else return NextResponse.json({ message: 'Jenis laporan tidak valid.' }, { status: 400 });

    // Siapkan FormData baru untuk dikirim ke Laravel
    const backendFormData = new FormData();
    backendFormData.append('jenis_feedback', jenis_feedback);
    backendFormData.append('pesan_feedback', pesan_feedback);
    if (jenis_laporan === 'droping' && jenis_feedback === 'diterima' && volume_air) backendFormData.append('volume_air', volume_air);
    if (jenis_laporan === 'kekeringan' && tahap_feedback) backendFormData.append('tahap_feedback', tahap_feedback);
    if (jenis_laporan === 'kekeringan' && status_berdasarkan_survei) {
      backendFormData.append('status_berdasarkan_survei', status_berdasarkan_survei);
    }
    
    // ✅ PERBAIKAN: Gunakan format array 'lampiran[0]'
    if (surat_tugas) {
      backendFormData.append('lampiran[0]', surat_tugas); 
    }
    petugasIds.forEach((id) => backendFormData.append('petugas_ids[]', id));

    const response = await apiClient.post(endpoint, backendFormData, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data'
      }
    });

    return NextResponse.json(response.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("Error Validasi:", apiError.response?.data || apiError.message);
    const validationErrors = apiError.response?.data?.errors;
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal validasi', errors: validationErrors },
      { status: apiError.response?.status || 500 }
    );
  }
}
