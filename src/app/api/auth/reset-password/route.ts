import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const token = typeof body?.token === 'string' ? body.token : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    const passwordConfirmation = typeof body?.password_confirmation === 'string' ? body.password_confirmation : ''

    if (!email || !token || !password || !passwordConfirmation) {
      return NextResponse.json({ success: false, message: 'Data reset password belum lengkap.' }, { status: 422 })
    }
    if (password !== passwordConfirmation) {
      return NextResponse.json({ success: false, message: 'Password dan konfirmasi password harus sama.' }, { status: 422 })
    }

    const response = await apiClient.post('/password/reset', {
      email,
      token,
      password,
      password_confirmation: passwordConfirmation,
    })

    return NextResponse.json({ success: true, message: response.data?.message || 'Password berhasil diperbarui.' })
  } catch (error: any) {
    const status = error.response?.status
    const backendMessage = error.response?.data?.message
    const fieldMessage = error.response?.data?.errors?.token?.[0]
      || error.response?.data?.errors?.email?.[0]
      || error.response?.data?.errors?.password?.[0]
    const message = fieldMessage || backendMessage
      || (status === 422 ? 'Tautan tidak valid atau sudah kedaluwarsa. Minta tautan reset baru.' : 'Password belum dapat diperbarui. Coba lagi.')

    if (status === 404) {
      return NextResponse.json({ success: false, message: 'Layanan reset password belum tersedia di server.' }, { status: 503 })
    }
    console.error('Gagal reset password:', error.response?.data || error.message)
    return NextResponse.json({ success: false, message }, { status: status && status < 500 ? status : 502 })
  }
}
