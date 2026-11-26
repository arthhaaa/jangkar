import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import apiClient from '@/services/api-client';

export async function GET() {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });

    const response = await apiClient.get('/survei-geolistrik', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error('Gagal mengambil hasil survei geolistrik:', error.response?.data || error.message);
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengambil hasil survei geolistrik' },
      { status: error.response?.status || 500 },
    );
  }
}
