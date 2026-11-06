import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function GET(req: Request) {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await apiClient.get('/v1/laporan-kekeringan', { headers });

    return NextResponse.json({
      kekeringan: response.data.data || response.data,
    });
  } catch (error: any) {
    console.error("Error Publik API:", error.response?.data || error.message);
    
    // ✅ JIKA ERROR 401 (Unauthorized), KEMBALIKAN ARRAY KOSONG AGAR FRONTEND TIDAK CRASH
    if (error.response?.status === 401) {
      return NextResponse.json({ kekeringan: [] }, { status: 200 });
    }

    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data' }, 
      { status: error.response?.status || 500 }
    );
  }
}