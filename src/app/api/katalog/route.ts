import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'
import { KATALOG_DATA_DEFAULT } from '@/lib/katalog-data'

function extractRows(value: any): any[] {
  let current = value
  for (let depth = 0; depth < 4 && current; depth += 1) {
    if (Array.isArray(current)) return current
    current = current.data
  }
  return []
}

export async function GET() {
  try {
    const response = await apiClient.get('/katalog')
    const rows = extractRows(response.data)
    return NextResponse.json({
      success: true,
      source: rows.length ? 'backend' : 'default',
      total: rows.length || KATALOG_DATA_DEFAULT.length,
      data: rows.length ? rows : KATALOG_DATA_DEFAULT,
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
