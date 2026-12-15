import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import apiClient from '@/services/api-client';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET() {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });

    const response = await apiClient.get('/survei-geolistrik', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(response.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error('Gagal mengambil hasil survei geolistrik:', apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengambil hasil survei geolistrik' },
      { status: apiError.response?.status || 500 },
    );
  }
}
