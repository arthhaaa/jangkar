import { NextResponse } from 'next/server'
import apiClient from '@/services/api-client'
import { toApiErrorInfo } from '@/lib/api-error-info';
import { isApiRecord } from '@/lib/report-rows';

type GeoFeature = Record<string, unknown> & { type: 'Feature'; properties?: Record<string, unknown> | null };
type GeoFeatureCollection = Record<string, unknown> & { type: 'FeatureCollection'; features: GeoFeature[] };

const endpointBySlug: Record<string, string> = {
  embung: '/peta/sebaran-embung',
  'analisis-kekeringan': '/peta/sebaran-kekeringan',
  'sumber-air': '/peta/sebaran-mata-air',
  'lokasi-dropping-air': '/peta/sebaran-dropping-air',
  'survei-geolistrik': '/peta/sebaran-mata-air',
}

function featureCollection(value: unknown): GeoFeatureCollection | null {
  let current: unknown = value
  for (let depth = 0; depth < 5; depth += 1) {
    if (isApiRecord(current) && current.type === 'FeatureCollection' && Array.isArray(current.features)) {
      const features = current.features.filter((item): item is GeoFeature => isApiRecord(item) && item.type === 'Feature')
      return { ...current, type: 'FeatureCollection', features }
    }
    if (Array.isArray(current) && current.every((item) => isApiRecord(item) && item.type === 'Feature')) {
      return { type: 'FeatureCollection', features: current as GeoFeature[] }
    }
    current = isApiRecord(current) ? current.data : null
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

    let collection: GeoFeatureCollection | (Record<string, unknown> & { features: GeoFeature[] })
    if (slug === 'batas-wilayah') {
      const [kecamatan, desa] = await Promise.all([
        fetchLayer('/peta/poligon-kecamatan'),
        fetchLayer('/peta/poligon-desa'),
      ])
      collection = {
        type: 'FeatureCollection',
        name: 'batas-wilayah-jember',
        features: [
          ...kecamatan.features.map((feature) => ({ ...feature, properties: { ...(feature.properties ?? {}), tingkat_administrasi: 'kecamatan' } })),
          ...desa.features.map((feature) => ({ ...feature, properties: { ...(feature.properties ?? {}), tingkat_administrasi: 'desa' } })),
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
  } catch (error) {
    const apiError = toApiErrorInfo(error);
    return NextResponse.json({ message: apiError.response?.data?.message || apiError.message || 'Data gagal diunduh.' }, { status: apiError.response?.status || 502 })
  }
}
