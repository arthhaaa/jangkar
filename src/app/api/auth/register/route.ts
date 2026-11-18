import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'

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
  } catch (error: any) {
    console.error('=== REGISTER WARGA ERROR ===')
    console.error(error.message)
    console.error(error.response?.data)

    return NextResponse.json(
      {
        success: false,
        message: error.response?.data?.message ?? 'Gagal registrasi',
        errors: error.response?.data?.errors,
      },
      { status: error.response?.status ?? 500 }
    )
  }
}