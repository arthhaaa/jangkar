import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'
import { KATALOG_DATA_DEFAULT } from '@/lib/katalog-data'
import { cookies } from 'next/headers'
import { toApiErrorInfo } from '@/lib/api-error-info';

type CatalogRow = Record<string, unknown> & {
  id?: string | number;
  id_user?: string | number;
  layer_key?: string;
  slug?: string;
  user_id?: string | number;
};

function asRecord(value: unknown): CatalogRow {
  return typeof value === 'object' && value !== null ? value as CatalogRow : {};
}

function extractRows(value: unknown): CatalogRow[] {
  let current: unknown = value
  for (let depth = 0; depth < 4 && current; depth += 1) {
    if (Array.isArray(current)) return current.map(asRecord)
    current = asRecord(current).data
  }
  return []
}

function combineDefaults(rows: CatalogRow[]) {
  const combined = new Map<string, CatalogRow>(KATALOG_DATA_DEFAULT.map((item) => [item.slug, item]))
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
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    console.error('Gagal memuat katalog backend:', apiError.response?.data || apiError.message)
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

const getUserId = (user: unknown) => {
  const record = asRecord(user)
  return record.id ?? record.id_user ?? record.user_id
}
const getDatasetOwnerId = (dataset: CatalogRow) => {
  const owner = dataset?.pemilik ?? dataset?.pengunggah ?? dataset?.uploaded_by ?? dataset?.created_by ?? dataset?.user ?? dataset?.owner
  const ownerRecord = asRecord(owner)
  const value = dataset.id_user ?? dataset.user_id ?? dataset.uploader_id ?? dataset.pengunggah_id ?? dataset.created_by_id
    ?? (typeof owner === 'object' ? ownerRecord.id ?? ownerRecord.id_user ?? ownerRecord.user_id : owner)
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
  const dataset = extractRows(response.data).find((item) => String(item.id ?? item.slug ?? '') === id)
  if (!dataset) {
    const error = Object.assign(new Error('Dataset tidak ditemukan.'), { status: 404 })
    throw error
  }
  const userId = getUserId(user)
  const ownerId = getDatasetOwnerId(dataset)
  if (userId == null || !ownerId) {
    const error = Object.assign(new Error('Kepemilikan dataset belum tercatat, sehingga perubahan tidak dapat diverifikasi.'), { status: 403 })
    throw error
  }
  if (String(userId) !== ownerId) {
    const error = Object.assign(new Error('Hanya akun pengunggah dataset yang dapat mengubah atau menghapusnya.'), { status: 403 })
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
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    return NextResponse.json({ message: apiError.response?.data?.message || apiError.message || 'Gagal menambahkan katalog.' }, { status: apiError.status || apiError.response?.status || 500 })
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
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    return NextResponse.json({ message: apiError.response?.data?.message || apiError.message || 'Gagal mengubah katalog.' }, { status: apiError.status || apiError.response?.status || 500 })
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
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    return NextResponse.json({ message: apiError.response?.data?.message || apiError.message || 'Gagal menghapus katalog.' }, { status: apiError.status || apiError.response?.status || 500 })
  }
}
