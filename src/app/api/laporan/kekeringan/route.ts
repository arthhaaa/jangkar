import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const token = (await cookies()).get('auth_token')?.value;

    if (!token) {
      return NextResponse.json({ message: 'Sesi login habis.' }, { status: 401 });
    }

    const laravelRes = await apiClient.post('/laporan-kekeringan', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${token}` 
      }
    });

    return NextResponse.json(laravelRes.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengirim laporan' },
      { status: apiError.response?.status || 500 }
    );
  }
}
