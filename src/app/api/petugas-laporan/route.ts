import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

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

    // ✅ JIKA FRONTEND MINTA DAFTAR SURVEI (Untuk cek sudah disurvei atau belum)
    if (cekSurvei === 'true') {
      const response = await apiClient.get('/v1/survei-lapangan', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return NextResponse.json(response.data);
    }

    // Jika ada ?id=... (untuk load koordinat di form survei)
    if (id) {
      const response = await apiClient.get(`/v1/laporan-kekeringan/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return NextResponse.json(response.data);
    }

    // Ambil semua laporan (untuk titik di peta)
    const [kekeringan, droping, geolistrik] = await Promise.all([
      apiClient.get('/v1/laporan-kekeringan', { headers: { Authorization: `Bearer ${token}` } }),
      apiClient.get('/v1/laporan-droping-air', { headers: { Authorization: `Bearer ${token}` } }),
      apiClient.get('/v1/laporan-geolistrik', { headers: { Authorization: `Bearer ${token}` } }),
    ]);

    return NextResponse.json({
      kekeringan: kekeringan.data.data || kekeringan.data,
      droping: droping.data.data || droping.data,
      geolistrik: geolistrik.data.data || geolistrik.data,
    });
  } catch (error: any) {
    return NextResponse.json({ message: 'Gagal mengambil data' }, { status: 500 });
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

    // Tembak endpoint POST survei lapangan sesuai Swagger Laravel
    const laravelRes = await apiClient.post('/v1/survei-lapangan', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${token}`
      }
    });

    return NextResponse.json(laravelRes.data);
  } catch (error: any) {
    console.error("Error POST Survei:", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal menyimpan survei' },
      { status: error.response?.status || 500 }
    );
  }
}