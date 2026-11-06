import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const token = (await cookies()).get('auth_token')?.value;

    if (!token) {
      return NextResponse.json({ message: 'Sesi login habis.' }, { status: 401 });
    }

    const laravelRes = await apiClient.post('/v1/laporan-kekeringan', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${token}` 
      }
    });

    return NextResponse.json(laravelRes.data);
  } catch (error: any) {
    return NextResponse.json(
      { message: error.response?.data?.message || 'Gagal mengirim laporan' },
      { status: error.response?.status || 500 }
    );
  }
}