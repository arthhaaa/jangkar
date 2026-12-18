import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { fetchAllApiRows } from '@/lib/api-paginated-rows';
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function GET() {
  try {
    const token = (await cookies()).get('auth_token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Sesi habis' }, { status: 401 });
    }

    const rows = await fetchAllApiRows('/survei-lapangan', token);

    return NextResponse.json({ data: rows });
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error("Error Admin Survei:", apiError.response?.data || apiError.message);
    return NextResponse.json(
      { message: apiError.response?.data?.message || 'Gagal mengambil data survei' },
      { status: apiError.response?.status || 500 }
    );
  }
}
