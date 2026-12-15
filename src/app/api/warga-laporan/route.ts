import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET(req: Request) {
  try {
    // ✅ Ambil token dari cookie
    const token = (await cookies()).get('auth_token')?.value;
    
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    // ✅ Ambil ketiga data sekaligus dengan menyertakan token
    const [kekeringan, droping, geolistrik] = await Promise.all([
      apiClient.get('/laporan-kekeringan', { headers: { Authorization: `Bearer ${token}` } }),
      apiClient.get('/laporan-droping-air', { headers: { Authorization: `Bearer ${token}` } }),
      apiClient.get('/laporan-geolistrik', { headers: { Authorization: `Bearer ${token}` } }),
    ]);

    return NextResponse.json({
      kekeringan: kekeringan.data.data || kekeringan.data,
      droping: droping.data.data || droping.data,
      geolistrik: geolistrik.data.data || geolistrik.data,
    });
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("Error Warga API:", apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengambil data' },
      { status: apiError.response?.status || 500 }
    );
  }
}
