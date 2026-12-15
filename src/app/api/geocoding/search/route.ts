import { NextResponse } from 'next/server';
import { isApiRecord } from '@/lib/report-rows';

const JEMBER_BBOX = '113.15,-8.7,114.1,-7.5';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim() || '';
  if (query.length < 3) return NextResponse.json({ results: [] });
  if (query.length > 120) {
    return NextResponse.json({ message: 'Pencarian alamat terlalu panjang.' }, { status: 400 });
  }

  try {
    const params = new URLSearchParams({
      q: `${query}, Jember, Indonesia`,
      bbox: JEMBER_BBOX,
      lat: '-8.1724',
      lon: '113.7008',
      zoom: '10',
      location_bias_scale: '0.2',
      countrycode: 'ID',
      lang: 'id',
      limit: '6',
    });
    const response = await fetch(`https://photon.komoot.io/api/?${params}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Geocoding service returned ${response.status}`);

    const data: unknown = await response.json();
    const features = isApiRecord(data) && Array.isArray(data.features) ? data.features : [];
    const results = features.flatMap((value) => {
      if (!isApiRecord(value)) return [];
      const geometry = isApiRecord(value.geometry) ? value.geometry : {};
      const coordinates = geometry.coordinates;
      const properties = isApiRecord(value.properties) ? value.properties : {};
      if (!Array.isArray(coordinates) || coordinates.length < 2) return [];
      if (String(properties.countrycode || '').toLowerCase() !== 'id') return [];
      const administrativeArea = [properties.city, properties.county, properties.state]
        .filter((part) => typeof part === 'string')
        .join(' ')
        .toLowerCase();
      if (!administrativeArea.includes('jember')) return [];

      const parts = [
        properties.name,
        properties.housenumber && properties.street
          ? `${properties.housenumber} ${properties.street}`
          : properties.street,
        properties.district,
        properties.city,
        properties.county,
        properties.state,
      ].filter((part): part is string => typeof part === 'string' && part.trim().length > 0);
      const label = [...new Set(parts)].join(', ');
      if (!label) return [];

      return [{
        label,
        coordinates: [Number(coordinates[0]), Number(coordinates[1])],
      }];
    });

    return NextResponse.json({ results });
  } catch (error) {
    console.error('Gagal mencari alamat:', error);
    return NextResponse.json(
      { message: 'Pencarian alamat sedang tidak tersedia. Anda tetap bisa memilih titik langsung di peta.' },
      { status: 502 },
    );
  }
}
