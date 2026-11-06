import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function GET(req: Request) {
  try {
    // ✅ Ambil token dari cookie
    const token = (await cookies()).get('auth_token')?.value;
    
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    // ✅ Ambil ketiga data sekaligus dengan menyertakan token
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
    console.error("Error Warga API:", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data' }, 
      { status: error.response?.status || 500 }
    );
  }
}