import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { ENDPOINTS } from '@/services/endpoint';

const knownTujuan = [
  { id: 'TDA01', nama_tujuan: 'Kebutuhan Rumah Tangga' },
  { id: 'TDA02', nama_tujuan: 'Kebun / Pertanian' },
  { id: 'TDA03', nama_tujuan: 'Lainnya' },
  { id: 'TDA04', nama_tujuan: 'Peternakan' },
];

export async function GET() {
  try {
    const response = await apiClient.get(ENDPOINTS.TUJUAN_DROPING_AIR);
    const payload = response.data?.data ?? response.data;
    return NextResponse.json({ data: Array.isArray(payload) && payload.length ? payload : knownTujuan });
  } catch (error: any) {
    console.error('Gagal memuat master tujuan dropping air:', error.response?.data || error.message);
    return NextResponse.json({ data: knownTujuan });
  }
}
