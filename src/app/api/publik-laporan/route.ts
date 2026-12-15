import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET(req: Request) {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await apiClient.get('/laporan-kekeringan', { headers });

    return NextResponse.json({
      kekeringan: response.data.data || response.data,
    });
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("Error Publik API:", apiError.response?.data || apiError.message);
    
    // ✅ JIKA ERROR 401 (Unauthorized), KEMBALIKAN ARRAY KOSONG AGAR FRONTEND TIDAK CRASH
    if (apiError.response?.status === 401) {
      return NextResponse.json({ kekeringan: [] }, { status: 200 });
    }

    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengambil data' },
      { status: apiError.response?.status || 500 }
    );
  }
}
