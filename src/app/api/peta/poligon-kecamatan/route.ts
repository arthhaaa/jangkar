
import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME } from '@/services/endpoint';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET() {
  try {
    const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    // Tembak backend Laravel (baseURL sudah ada /api/v1)
    const response = await apiClient.get('/peta/poligon-kecamatan', { headers });
    return NextResponse.json(response.data);
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("Error API Kecamatan:", apiError.message);
    return NextResponse.json({ type: 'FeatureCollection', features: [] }, { status: 200 });
  }
}