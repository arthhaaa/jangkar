import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    
    const jenis_laporan = formData.get('jenis_laporan') as string;
    const laporan_id = formData.get('laporan_id') as string;
    const jenis_feedback = formData.get('jenis_feedback') as string;
    const tahap_feedback = formData.get('tahap_feedback') as string | null;
    const pesan_feedback = formData.get('pesan_feedback') as string;
    const petugasIds = formData.getAll('petugas_ids[]').map(String).filter(Boolean);
    
    // ✅ Ambil file (jika ada)
    const surat_tugas = formData.get('surat_tugas') as File | null;

    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    const perluPenugasan = jenis_laporan === 'droping'
      || (jenis_laporan === 'kekeringan' && tahap_feedback !== 'keputusan_akhir');
    if (jenis_feedback === 'diterima' && perluPenugasan && (petugasIds.length < 2 || petugasIds.length > 5)) {
      return NextResponse.json({ message: 'Pilih 2 sampai 5 petugas untuk laporan yang disetujui.' }, { status: 400 });
    }

    // Tentukan endpoint backend Laravel
    let endpoint = '';
    if (jenis_laporan === 'kekeringan') endpoint = `/laporan-kekeringan/${laporan_id}/feedback`;
    else if (jenis_laporan === 'droping') endpoint = `/laporan-droping-air/${laporan_id}/feedback`;
    else if (jenis_laporan === 'geolistrik') endpoint = `/laporan-geolistrik/${laporan_id}/feedback`;
    else return NextResponse.json({ message: 'Jenis laporan tidak valid.' }, { status: 400 });

    // Siapkan FormData baru untuk dikirim ke Laravel
    const backendFormData = new FormData();
    backendFormData.append('jenis_feedback', jenis_feedback);
    backendFormData.append('pesan_feedback', pesan_feedback);
    if (jenis_laporan === 'kekeringan' && tahap_feedback) backendFormData.append('tahap_feedback', tahap_feedback);
    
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
  } catch (error: any) {
    console.error("Error Validasi:", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal validasi' }, 
      { status: error.response?.status || 500 }
    );
  }
}
