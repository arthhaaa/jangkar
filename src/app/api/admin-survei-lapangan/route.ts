import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function GET(req: Request) {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    // Sesuaikan endpoint ini dengan route Swagger Laravel Anda
    // Contoh: /v1/survei-lapangan (mengambil semua data survei)
    const response = await apiClient.get('/v1/survei-lapangan', {
      headers: { Authorization: `Bearer ${token}` }
    });

    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error("Error Admin Survei:", error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil data survei' }, 
      { status: error.response?.status || 500 }
    );
  }
}