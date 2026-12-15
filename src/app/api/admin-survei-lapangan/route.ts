import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET(req: Request) {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    const response = await apiClient.get('/survei-lapangan', {
      headers: { Authorization: `Bearer ${token}` }
    });

    return NextResponse.json(response.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("Error Admin Survei:", apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengambil data survei' },
      { status: apiError.response?.status || 500 }
    );
  }
}
