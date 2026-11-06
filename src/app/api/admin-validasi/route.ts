import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    
    const jenis_laporan = formData.get('jenis_laporan') as string;
    const laporan_id = formData.get('laporan_id') as string;
    const jenis_feedback = formData.get('jenis_feedback') as string;
    const pesan_feedback = formData.get('pesan_feedback') as string;
    
    // ✅ Ambil file (jika ada)
    const surat_tugas = formData.get('surat_tugas') as File | null;

    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    // Tentukan endpoint backend Laravel
    let endpoint = '';
    if (jenis_laporan === 'kekeringan') endpoint = `/v1/laporan-kekeringan/${laporan_id}/feedback`;
    else if (jenis_laporan === 'droping') endpoint = `/v1/laporan-droping-air/${laporan_id}/feedback`;
    else if (jenis_laporan === 'geolistrik') endpoint = `/v1/laporan-geolistrik/${laporan_id}/feedback`;

    // Siapkan FormData baru untuk dikirim ke Laravel
    const backendFormData = new FormData();
    backendFormData.append('jenis_feedback', jenis_feedback);
    backendFormData.append('pesan_feedback', pesan_feedback);
    
    // ✅ PERBAIKAN: Gunakan format array 'lampiran[0]'
    if (surat_tugas) {
      backendFormData.append('lampiran[0]', surat_tugas); 
    }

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