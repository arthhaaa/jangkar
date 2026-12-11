import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'

const endpointBySlug: Record<string, string> = {
  embung: '/peta/sebaran-embung',
  'analisis-kekeringan': '/peta/sebaran-kekeringan',
  'sumber-air': '/peta/sebaran-mata-air',
  'lokasi-dropping-air': '/peta/sebaran-dropping-air',
  'survei-geolistrik': '/peta/sebaran-mata-air',
}

function featureCollection(value: any): any | null {
  let current = value
  for (let depth = 0; depth < 5 && current; depth += 1) {
    if (current.type === 'FeatureCollection' && Array.isArray(current.features)) return current
    if (Array.isArray(current) && current.every((item) => item?.type === 'Feature')) return { type: 'FeatureCollection', features: current }
    current = current.data
  }
  return null
}

async function fetchLayer(endpoint: string) {
  const response = await apiClient.get(endpoint)
  const collection = featureCollection(response.data)
  if (!collection || collection.features.length === 0) throw new Error('Dataset kosong atau belum tersedia untuk diunduh.')
  return collection
}

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug') || ''
  try {
    if (slug === 'potensi-kekeringan') {
      const metadataResponse = await apiClient.get('/analisis-potensi-kekeringan')
      const metadata = metadataResponse.data?.data
      if (!metadata?.kode) throw new Error('Kode layer raster potensi kekeringan tidak tersedia.')
      const rasterResponse = await apiClient.get(`/analisis-potensi-kekeringan/${encodeURIComponent(metadata.kode)}/image`, { responseType: 'arraybuffer' })
      const contentType = typeof rasterResponse.headers['content-type'] === 'string' ? rasterResponse.headers['content-type'] : 'image/png'
      const extension = contentType.includes('jpeg') ? 'jpg' : contentType.includes('tiff') ? 'tif' : 'png'
      return new NextResponse(rasterResponse.data, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="potensi-kekeringan-jember.${extension}"`,
          'Cache-Control': 'no-store',
        },
      })
    }

    let collection: any
    if (slug === 'batas-wilayah') {
      const [kecamatan, desa] = await Promise.all([
        fetchLayer('/peta/poligon-kecamatan'),
        fetchLayer('/peta/poligon-desa'),
      ])
      collection = {
        type: 'FeatureCollection',
        name: 'batas-wilayah-jember',
        features: [
          ...kecamatan.features.map((feature: any) => ({ ...feature, properties: { ...feature.properties, tingkat_administrasi: 'kecamatan' } })),
          ...desa.features.map((feature: any) => ({ ...feature, properties: { ...feature.properties, tingkat_administrasi: 'desa' } })),
        ],
      }
    } else {
      const endpoint = endpointBySlug[slug]
      if (!endpoint) return NextResponse.json({ message: 'Dataset ini belum memiliki file unduhan.' }, { status: 404 })
      collection = { ...await fetchLayer(endpoint), name: slug }
    }

    const fileName = `${slug}-jember.geojson`
    return new NextResponse(JSON.stringify(collection, null, 2), {
      headers: {
        'Content-Type': 'application/geo+json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error: any) {
    return NextResponse.json({ message: error.response?.data?.message || error.message || 'Data gagal diunduh.' }, { status: error.response?.status || 502 })
  }
}
