import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import apiClient from '@/services/api-client'
import { AUTH_COOKIE_NAME } from '@/services/endpoint'
import { isSuperadminToken, isManagedUserRole } from '@/lib/superadmin-user-access'

function unwrapUser(payload: unknown): Record<string, unknown> | null {
  let value = payload
  for (let depth = 0; depth < 5 && value && typeof value === 'object'; depth += 1) {
    const record = value as Record<string, unknown>
    if (record.user && typeof record.user === 'object') {
      value = record.user
      continue
    }
    if (record.data && typeof record.data === 'object') {
      value = record.data
      continue
    }
    break
  }
  return value && typeof value === 'object' ? value as Record<string, unknown> : null
}

function extractUsers(payload: unknown): Record<string, unknown>[] {
  let value = payload
  for (let depth = 0; depth < 5 && value && typeof value === 'object' && !Array.isArray(value); depth += 1) {
    const record = value as Record<string, unknown>
    if (Array.isArray(record.data)) {
      value = record.data
      break
    }
    if (Array.isArray(record.users)) {
      value = record.users
      break
    }
    if (record.data && typeof record.data === 'object') {
      value = record.data
      continue
    }
    break
  }
  return Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object') : []
}

function hasContactDetails(user: Record<string, unknown>) {
  const address = user.alamat ?? user.alamat_lengkap ?? user.address
  const phone = user.no_hp ?? user.nomor_hp ?? user.nomor_telepon ?? user.telepon ?? user.phone_number ?? user.phone
  return Boolean(String(address ?? '').trim() || String(phone ?? '').trim())
}

async function getManagedTarget(id: string, token: string) {
  const response = await apiClient.get(`/admin/users/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return unwrapUser(response.data)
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
    // Validasi role dari daftar admin/petugas, lalu ambil data detail agar
    // field kontak yang tidak disertakan endpoint daftar tetap tersedia.
    const listResponse = await apiClient.get('/admin/users', {
      headers: { Authorization: `Bearer ${token}` },
    })
    const listedUser = extractUsers(listResponse.data).find((item) =>
      [item.id, item.id_user, item.user_id].some((value) => value != null && String(value) === id),
    )
    if (!listedUser || !isManagedUserRole(listedUser)) {
      return NextResponse.json({ success: false, message: 'Hanya akun admin dan petugas yang dapat dikelola' }, { status: 403 })
    }
    const detailIds = Array.from(new Set([
      listedUser.id_user,
      listedUser.user_id,
      listedUser.id,
      id,
    ].filter((value) => value != null).map(String)))
    const detailResponses = await Promise.all(detailIds.flatMap((detailId) =>
      ['/admin/users', '/users'].map((endpoint) => apiClient.get(`${endpoint}/${encodeURIComponent(detailId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null)),
    ))
    const detailCandidates = detailResponses
      .map((detailResponse) => detailResponse ? unwrapUser(detailResponse.data) : null)
      .filter((detail): detail is Record<string, unknown> => Boolean(detail && isManagedUserRole(detail)))
    const user = detailCandidates.find(hasContactDetails) ?? detailCandidates[0] ?? listedUser
    return NextResponse.json({ success: true, data: user })
  } catch (error: unknown) {
    const apiError = error as { response?: { status?: number; data?: { message?: string } } }
    const status = apiError.response?.status ?? 500
    return NextResponse.json(
      { success: false, message: apiError.response?.data?.message ?? 'Gagal ambil user' },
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
    const target = await getManagedTarget(id, token)
    if (!target || !isManagedUserRole(target)) {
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
  } catch (error: unknown) {
    const apiError = error as { response?: { status?: number; data?: { message?: string; errors?: unknown } } }
    const status = apiError.response?.status ?? 500
    return NextResponse.json(
      {
        success: false,
        message: apiError.response?.data?.message ?? 'Gagal update user',
        errors: apiError.response?.data?.errors,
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
    const target = await getManagedTarget(id, token)
    if (!target || !isManagedUserRole(target)) {
      return NextResponse.json({ success: false, message: 'Hanya akun admin dan petugas yang dapat dihapus' }, { status: 404 })
    }

    const res = await apiClient.delete(`/admin/users/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    return NextResponse.json({
      ...(res.data && typeof res.data === 'object' ? res.data : {}),
      success: res.data?.success ?? true,
    })
  } catch (error: unknown) {
    const apiError = error as { response?: { status?: number; data?: { message?: string; errors?: unknown } } }
    const status = apiError.response?.status ?? 500
    return NextResponse.json(
      { success: false, message: apiError.response?.data?.message ?? 'Gagal hapus user', errors: apiError.response?.data?.errors },
      { status }
    )
  }
}
