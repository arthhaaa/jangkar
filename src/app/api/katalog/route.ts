import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'
import { KATALOG_DATA_DEFAULT } from '@/lib/katalog-data'
import { cookies } from 'next/headers'

function extractRows(value: any): any[] {
  let current = value
  for (let depth = 0; depth < 4 && current; depth += 1) {
    if (Array.isArray(current)) return current
    current = current.data
  }
  return []
}

function combineDefaults(rows: any[]) {
  const combined = new Map<string, any>(KATALOG_DATA_DEFAULT.map((item) => [item.slug, item]))
  rows.forEach((item) => {
    const slug = String(item.slug || item.layer_key || item.id || '')
    const existing = combined.get(slug) || KATALOG_DATA_DEFAULT.find((row) => row.layer_key === item.layer_key)
    combined.set(existing?.slug || slug, { ...existing, ...item, slug: item.slug || existing?.slug || slug })
  })
  return Array.from(combined.values())
}

export async function GET() {
  try {
    const response = await apiClient.get('/katalog')
    const rows = extractRows(response.data)
    const data = rows.length ? combineDefaults(rows) : KATALOG_DATA_DEFAULT
    return NextResponse.json({
      success: true,
      source: rows.length ? 'backend' : 'default',
      total: data.length,
      data,
    })
  } catch (error: any) {
    console.error('Gagal memuat katalog backend:', error.response?.data || error.message)
    return NextResponse.json({
      success: true,
      source: 'default',
      total: KATALOG_DATA_DEFAULT.length,
      data: KATALOG_DATA_DEFAULT,
    })
  }
}

async function requireToken() {
  const token = (await cookies()).get('auth_token')?.value
  if (!token) return null
  return token
}

async function readCatalogPayload(request: Request) {
  return request.headers.get('content-type')?.includes('multipart/form-data')
    ? request.formData()
    : request.json()
}

const getUserId = (user: any) => user?.id ?? user?.id_user ?? user?.user_id
const getDatasetOwnerId = (dataset: any) => {
  const owner = dataset?.pemilik ?? dataset?.pengunggah ?? dataset?.uploaded_by ?? dataset?.created_by ?? dataset?.user ?? dataset?.owner
  const value = dataset?.id_user ?? dataset?.user_id ?? dataset?.uploader_id ?? dataset?.pengunggah_id ?? dataset?.created_by_id
    ?? (typeof owner === 'object' ? owner?.id ?? owner?.id_user ?? owner?.user_id : owner)
  return value == null ? '' : String(value)
}

async function getAuthenticatedUser(token: string) {
  const response = await apiClient.get('/me', { headers: { Authorization: `Bearer ${token}` } })
  return response.data?.data ?? response.data
}

async function assertDatasetOwner(id: string, token: string) {
  const [user, response] = await Promise.all([
    getAuthenticatedUser(token),
    apiClient.get('/katalog', { headers: { Authorization: `Bearer ${token}` } }),
  ])
  const dataset = extractRows(response.data).find((item: any) => String(item?.id ?? item?.slug ?? '') === id)
  if (!dataset) {
    const error: any = new Error('Dataset tidak ditemukan.')
    error.status = 404
    throw error
  }
  const userId = getUserId(user)
  const ownerId = getDatasetOwnerId(dataset)
  if (userId == null || !ownerId) {
    const error: any = new Error('Kepemilikan dataset belum tercatat, sehingga perubahan tidak dapat diverifikasi.')
    error.status = 403
    throw error
  }
  if (String(userId) !== ownerId) {
    const error: any = new Error('Hanya akun pengunggah dataset yang dapat mengubah atau menghapusnya.')
    error.status = 403
    throw error
  }
  return user
}

export async function POST(request: Request) {
  const token = await requireToken()
  if (!token) return NextResponse.json({ message: 'Silakan masuk untuk menambahkan katalog.' }, { status: 401 })
  try {
    const body = await readCatalogPayload(request)
    const user = await getAuthenticatedUser(token)
    const userId = getUserId(user)
    if (userId != null) {
      if (body instanceof FormData) body.set('id_user', String(userId))
      else body.id_user = userId
    }
    const response = await apiClient.post('/katalog', body, { headers: { Authorization: `Bearer ${token}` } })
    return NextResponse.json(response.data, { status: response.status })
  } catch (error: any) {
    return NextResponse.json({ message: error.response?.data?.message || error.message || 'Gagal menambahkan katalog.' }, { status: error.status || error.response?.status || 500 })
  }
}

export async function PUT(request: Request) {
  const token = await requireToken()
  if (!token) return NextResponse.json({ message: 'Silakan masuk untuk mengubah katalog.' }, { status: 401 })
  try {
    const body = await readCatalogPayload(request)
    const id = body instanceof FormData ? body.get('id') : body?.id
    if (!id) return NextResponse.json({ message: 'ID katalog wajib diisi.' }, { status: 400 })
    await assertDatasetOwner(String(id), token)
    const response = await apiClient.put(`/katalog/${encodeURIComponent(String(id))}`, body, { headers: { Authorization: `Bearer ${token}` } })
    return NextResponse.json(response.data, { status: response.status })
  } catch (error: any) {
    return NextResponse.json({ message: error.response?.data?.message || error.message || 'Gagal mengubah katalog.' }, { status: error.status || error.response?.status || 500 })
  }
}

export async function DELETE(request: Request) {
  const token = await requireToken()
  if (!token) return NextResponse.json({ message: 'Silakan masuk untuk menghapus katalog.' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ message: 'ID katalog wajib diisi.' }, { status: 400 })
  try {
    await assertDatasetOwner(id, token)
    const response = await apiClient.delete(`/katalog/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } })
    return NextResponse.json(response.data)
  } catch (error: any) {
    return NextResponse.json({ message: error.response?.data?.message || error.message || 'Gagal menghapus katalog.' }, { status: error.status || error.response?.status || 500 })
  }
}
