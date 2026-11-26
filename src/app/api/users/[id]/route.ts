import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import apiClient from '@/services/api-client'
import { AUTH_COOKIE_NAME } from '@/services/endpoint'
import { isSuperadminToken, isManagedUserRole } from '@/lib/superadmin-user-access'

async function isManagedTarget(id: string, token: string) {
  const response = await apiClient.get(`/admin/users/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const user = response.data?.data?.user ?? response.data?.data ?? response.data
  return isManagedUserRole(user)
}

// GET /api/users/{id}
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

  if (!token) {
    return NextResponse.json({ success: false, message: 'Belum login' }, { status: 401 })
  }

  try {
    if (!(await isSuperadminToken(token))) {
      return NextResponse.json({ success: false, message: 'Akses hanya untuk superadmin' }, { status: 403 })
    }
    if (!(await isManagedTarget(id, token))) {
      return NextResponse.json({ success: false, message: 'Hanya akun admin dan petugas yang dapat dikelola' }, { status: 403 })
    }
    // PERBAIKAN: Menambahkan /admin pada path
    const res = await apiClient.get(`/admin/users/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return NextResponse.json(res.data)
  } catch (error: any) {
    const status = error.response?.status ?? 500
    return NextResponse.json(
      { success: false, message: error.response?.data?.message ?? 'Gagal ambil user' },
      { status }
    )
  }
}

// PUT /api/users/{id}
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

  if (!token) {
    return NextResponse.json({ success: false, message: 'Belum login' }, { status: 401 })
  }

  try {
    if (!(await isSuperadminToken(token))) {
      return NextResponse.json({ success: false, message: 'Akses hanya untuk superadmin' }, { status: 403 })
    }
    if (!(await isManagedTarget(id, token))) {
      return NextResponse.json({ success: false, message: 'Hanya akun admin dan petugas yang dapat dikelola' }, { status: 403 })
    }
    const body = await req.json()
    delete body.id_role
    delete body.lokasi
    // PERBAIKAN: Menambahkan /admin pada path
    const res = await apiClient.put(`/admin/users/${id}`, body, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return NextResponse.json(res.data)
  } catch (error: any) {
    const status = error.response?.status ?? 500
    return NextResponse.json(
      {
        success: false,
        message: error.response?.data?.message ?? 'Gagal update user',
        errors: error.response?.data?.errors,
      },
      { status }
    )
  }
}

// DELETE /api/users/{id}
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value

  if (!token) {
    return NextResponse.json({ success: false, message: 'Belum login' }, { status: 401 })
  }

  try {
    if (!(await isSuperadminToken(token))) {
      return NextResponse.json({ success: false, message: 'Akses hanya untuk superadmin' }, { status: 403 })
    }
    if (!(await isManagedTarget(id, token))) {
      return NextResponse.json({ success: false, message: 'Hanya akun admin dan petugas yang dapat dikelola' }, { status: 403 })
    }
    // PERBAIKAN: Menambahkan /admin pada path
    const res = await apiClient.delete(`/admin/users/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return NextResponse.json(res.data)
  } catch (error: any) {
    const status = error.response?.status ?? 500
    return NextResponse.json(
      { success: false, message: error.response?.data?.message ?? 'Gagal hapus user' },
      { status }
    )
  }
}
