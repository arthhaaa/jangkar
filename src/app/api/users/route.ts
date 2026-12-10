import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import apiClient from '@/services/api-client'
import { AUTH_COOKIE_NAME } from '@/services/endpoint'
import { isAdminToken, isSuperadminToken, isManagedUserRole } from '@/lib/superadmin-user-access'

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
    const requestedRole = searchParams.get('role')?.toLowerCase() ?? ''
    const isSuperadmin = await isSuperadminToken(token)
    const isAdminPetugasLookup = requestedRole === 'ptg' && await isAdminToken(token)
    if (!isSuperadmin && !isAdminPetugasLookup) {
      return NextResponse.json({ success: false, message: 'Akses hanya untuk superadmin' }, { status: 403 })
    }

    const params: Record<string, string> = {}
    if (searchParams.get('role')) params.role = searchParams.get('role')!
    if (searchParams.get('search')) params.search = searchParams.get('search')!
    if (searchParams.get('page')) params.page = searchParams.get('page')!

    // PERBAIKAN: Mengubah '/v1/users' menjadi '/admin/users'
    // (Karena baseURL apiClient diasumsikan sudah memiliki '/api/v1')
    const res = await apiClient.get('/admin/users', {
      params,
      headers: { Authorization: `Bearer ${token}` },
    })

    // ==== NORMALISASI RESPONSE ====
    const laravelData = res.data

    let users: any[] = []
    let meta: any = null

    if (Array.isArray(laravelData)) {
      users = laravelData
    } else if (Array.isArray(laravelData?.data)) {
      users = laravelData.data
    } else if (Array.isArray(laravelData?.data?.data)) {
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
      data: users.filter((user) => isAdminPetugasLookup
        ? ['ptg', 'petugas', 'petugas_lapangan'].includes(String(user.id_role ?? user.role ?? '').toLowerCase())
        : isManagedUserRole(user)),
      meta,
    })
  } catch (error: any) {
    // Tambahkan log ini agar kita bisa melihat error asli dari backend di terminal
    console.log("Error GET /api/users:", error.response?.data || error.message)
    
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

    if (!(await isSuperadminToken(token))) {
      return NextResponse.json({ success: false, message: 'Akses hanya untuk superadmin' }, { status: 403 })
    }

    const body = await req.json()
    if (!['adm', 'ptg'].includes(body.id_role)) {
      return NextResponse.json({ success: false, message: 'Superadmin hanya dapat membuat akun admin atau petugas' }, { status: 422 })
    }
    // Lokasi rumah tidak digunakan untuk akun admin maupun petugas.
    if (body.id_role === 'adm') {
      delete body.lokasi
      delete body.id_desa
    } else {
      body.lokasi = null
      body.id_desa = null
    }

    // PERBAIKAN: Mengubah '/v1/users' menjadi '/admin/users'
    const res = await apiClient.post('/admin/users', body, {
      headers: { Authorization: `Bearer ${token}` },
    })

    return NextResponse.json(res.data, { status: 201 })
  } catch (error: any) {
    console.log("Error POST /api/users:", error.response?.data || error.message)
    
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
