import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import apiClient from '@/services/api-client'
import { AUTH_COOKIE_NAME } from '@/services/endpoint'

// GET /api/users — list semua user (admin & petugas)
export async function GET(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Belum login' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(req.url)
    const params: Record<string, string> = {}
    if (searchParams.get('role')) params.role = searchParams.get('role')!
    if (searchParams.get('search')) params.search = searchParams.get('search')!
    if (searchParams.get('page')) params.page = searchParams.get('page')!

    const res = await apiClient.get('/v1/users', {
      params,
      headers: { Authorization: `Bearer ${token}` },
    })

    // ==== NORMALISASI RESPONSE ====
    // Handle berbagai bentuk response dari Laravel:
    // 1. Array langsung: [...]
    // 2. { data: [...] }
    // 3. { data: { data: [...], current_page, last_page, ... } } — Pagination Laravel
    const laravelData = res.data

    let users: any[] = []
    let meta: any = null

    if (Array.isArray(laravelData)) {
      // Bentuk 1
      users = laravelData
    } else if (Array.isArray(laravelData?.data)) {
      // Bentuk 2
      users = laravelData.data
    } else if (Array.isArray(laravelData?.data?.data)) {
      // Bentuk 3 — Pagination Laravel
      users = laravelData.data.data
      meta = {
        current_page: laravelData.data.current_page,
        last_page: laravelData.data.last_page,
        per_page: laravelData.data.per_page,
        total: laravelData.data.total,
      }
    }

    return NextResponse.json({
      success: true,
      data: users,
      meta,
    })
  } catch (error: any) {
    const status = error.response?.status ?? 500
    return NextResponse.json(
      { success: false, message: error.response?.data?.message ?? 'Gagal ambil users' },
      { status }
    )
  }
}

// POST /api/users — buat user baru
export async function POST(req: Request) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Belum login' },
        { status: 401 }
      )
    }

    const body = await req.json()

    const res = await apiClient.post('/v1/users', body, {
      headers: { Authorization: `Bearer ${token}` },
    })

    return NextResponse.json(res.data, { status: 201 })
  } catch (error: any) {
    const status = error.response?.status ?? 500
    return NextResponse.json(
      {
        success: false,
        message: error.response?.data?.message ?? 'Gagal buat user',
        errors: error.response?.data?.errors,
      },
      { status }
    )
  }
}