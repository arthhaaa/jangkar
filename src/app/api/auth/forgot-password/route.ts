import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'
import { toApiErrorInfo } from '@/lib/api-error-info';


export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: false, message: 'Masukkan alamat email yang valid.' }, { status: 422 })
    }

    await apiClient.post('/password/forgot', { email })
    return NextResponse.json({
      success: true,
      message: 'Jika email terdaftar, tautan reset password akan dikirim.',
    })
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    const status = apiError.response?.status
    if (status === 422) {
      // Jangan mengungkap apakah suatu alamat email terdaftar.
      return NextResponse.json({
        success: true,
        message: 'Jika email terdaftar, tautan reset password akan dikirim.',
      })
    }
    if (status === 429) {
      return NextResponse.json({ success: false, message: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.' }, { status: 429 })
    }
    if (status === 404) {
      return NextResponse.json({ success: false, message: 'Layanan reset password belum tersedia di server.' }, { status: 503 })
    }
    console.error('Gagal meminta tautan reset password:', apiError.response?.data || apiError.message)
    return NextResponse.json({ success: false, message: 'Tautan reset belum dapat dikirim. Coba lagi nanti.' }, { status: 502 })
  }
}
