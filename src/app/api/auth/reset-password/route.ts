import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'
import { toApiErrorInfo } from '@/lib/api-error-info';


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
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    const status = apiError.response?.status
    const backendMessage = apiError.response?.data?.message
    const fieldMessage = apiError.response?.data?.errors?.token?.[0]
      || apiError.response?.data?.errors?.email?.[0]
      || apiError.response?.data?.errors?.password?.[0]
    const message = fieldMessage || backendMessage
      || (status === 422 ? 'Tautan tidak valid atau sudah kedaluwarsa. Minta tautan reset baru.' : 'Password belum dapat diperbarui. Coba lagi.')

    if (status === 404) {
      return NextResponse.json({ success: false, message: 'Layanan reset password belum tersedia di server.' }, { status: 503 })
    }
    console.error('Gagal reset password:', apiError.response?.data || apiError.message)
    return NextResponse.json({ success: false, message }, { status: status && status < 500 ? status : 502 })
  }
}
