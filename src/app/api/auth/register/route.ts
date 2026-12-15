import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function POST(req: Request) {
  try {
    const body = await req.json()

    // Paksa role jadi warga (untuk keamanan)
    // const payload = {
    //   ...body,
    //   id_role: 'wrg',
    // }

    // Teruskan ke Laravel (endpoint publik, tanpa auth)
    const res = await apiClient.post('/register', body)

    return NextResponse.json(
      {
        success: true,
        data: res.data.data ?? res.data,
        message: 'Registrasi berhasil',
      },
      { status: 201 }
    )
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error('=== REGISTER WARGA ERROR ===')
    console.error(apiError.message)
    console.error(apiError.response?.data)

    return NextResponse.json(
      {
        success: false,
        message: apiError.response?.data?.message ?? 'Gagal registrasi',
        errors: apiError.response?.data?.errors,
      },
      { status: apiError.response?.status ?? 500 }
    )
  }
}