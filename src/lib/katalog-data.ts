export type KatalogDataset = {
  id: string
  slug: string
  judul: string
  kategori: string
  deskripsi_singkat: string
  tipe_geometri: string
  layer_key: string
  geojson_endpoint: string
  foto: string
  foto_kredit?: string
}

export const KATALOG_DATA_DEFAULT: KatalogDataset[] = [
  { id: 'katalog-batas-wilayah', slug: 'batas-wilayah', judul: 'Batas Wilayah', kategori: 'Batas Wilayah', deskripsi_singkat: 'Batas administrasi kabupaten, kecamatan, dan desa untuk konteks analisis spasial.', tipe_geometri: 'Polygon / MultiPolygon', layer_key: 'batas_wilayah', geojson_endpoint: '/api/v1/peta/poligon-kecamatan dan /api/v1/peta/poligon-desa', foto: '/images/peta-jember.svg' },
  { id: 'katalog-embung', slug: 'embung', judul: 'Data Embung', kategori: 'Sumber Daya Air', deskripsi_singkat: 'Sebaran titik penampung air permukaan (embung) di Kabupaten Jember.', tipe_geometri: 'Point', layer_key: 'embung', geojson_endpoint: '/api/v1/peta/sebaran-embung', foto: 'https://cdn.antaranews.com/cache/1200x800/2020/02/13/1302-embung.jpg', foto_kredit: 'Foto ilustrasi embung di Boyolali · ANTARA Jateng' },
  { id: 'katalog-kekeringan', slug: 'analisis-kekeringan', judul: 'Analisis Kekeringan', kategori: 'Kekeringan', deskripsi_singkat: 'Sebaran laporan dan indikator wilayah terdampak kekeringan.', tipe_geometri: 'Point / Polygon', layer_key: 'kekeringan', geojson_endpoint: '/api/v1/peta/sebaran-kekeringan', foto: 'https://cdn.medcom.id/dynamic/content/2017/09/15/759099/NJvcC43B78.jpg?w=1024', foto_kredit: 'Foto kondisi kekeringan di Wonogiri · Medcom.id' },
  { id: 'katalog-potensi-kekeringan', slug: 'potensi-kekeringan', judul: 'Peta Potensi Kekeringan', kategori: 'Analisis Kekeringan', deskripsi_singkat: 'Peta raster klasifikasi potensi kekeringan untuk membantu membaca pola kerawanan wilayah.', tipe_geometri: 'Raster (PNG)', layer_key: 'potensi-kekeringan', geojson_endpoint: '/api/v1/analisis-potensi-kekeringan · raster PNG', foto: '/api/peta/potensi-kekeringan/image', foto_kredit: 'Visual raster analisis potensi kekeringan dari peta JANGKAR' },
  { id: 'katalog-mata-air', slug: 'sumber-air', judul: 'Sumber Mata Air', kategori: 'Sumber Daya Air', deskripsi_singkat: 'Lokasi dan informasi sumber mata air sebagai data pendukung pemantauan.', tipe_geometri: 'Point', layer_key: 'mataAir', geojson_endpoint: '/api/v1/peta/sebaran-mata-air', foto: 'https://asset.kompas.com/crops/OaVcFltT92zaRg6j3ro1aXQCidA%3D/0x0%3A0x0/750x500/data/photo/2025/12/03/69305854e6503.jpg', foto_kredit: 'Warga mengambil air dari sumber di Kecamatan Silo, Jember · Kompas.com' },
  { id: 'katalog-dropping-air', slug: 'lokasi-dropping-air', judul: 'Lokasi Dropping Air', kategori: 'Kegiatan Mitigasi', deskripsi_singkat: 'Sebaran permohonan dan lokasi kegiatan bantuan dropping air bersih.', tipe_geometri: 'Point', layer_key: 'droping', geojson_endpoint: '/api/v1/peta/sebaran-dropping-air', foto: 'https://cdn.antaranews.com/cache/1200x800/2024/07/16/desa-kediri.jpg', foto_kredit: 'Foto distribusi air bersih · ANTARA Jateng' },
  { id: 'katalog-geolistrik', slug: 'survei-geolistrik', judul: 'Survei Geolistrik', kategori: 'Survei', deskripsi_singkat: 'Lokasi dan data hasil survei geolistrik untuk identifikasi potensi air tanah.', tipe_geometri: 'Point', layer_key: 'geolistrik', geojson_endpoint: '/api/v1/survei-geolistrik dan /api/v1/peta/sebaran-mata-air', foto: '/images/geolistrik-1.jpg' },
]

// Untuk dataset bawaan, foto katalog dipilih dari aset yang sudah dipasangkan
// dengan jenis datanya. Foto lama pada record backend dapat berupa gambar generik.
function getBuiltInDataset(dataset: Partial<KatalogDataset>): KatalogDataset | undefined {
  const normalize = (value: unknown) => String(value || '').toLocaleLowerCase().replace(/[^a-z0-9]/g, '')
  const values = [dataset.slug, dataset.layer_key, dataset.id, dataset.judul].map(normalize).filter(Boolean)
  return KATALOG_DATA_DEFAULT.find((item) => {
    const aliases = [item.slug, item.layer_key, item.id, item.judul].map(normalize)
    return aliases.some((alias) => values.includes(alias) || values.some((value) => value.endsWith(alias)))
  })
}

export function resolveKatalogPhoto(dataset: Partial<KatalogDataset>): string {
  const builtIn = getBuiltInDataset(dataset)
  return builtIn?.foto || dataset.foto || '/images/background.png'
}

export function resolveKatalogPhotoCredit(dataset: Partial<KatalogDataset>): string | undefined {
  const builtIn = getBuiltInDataset(dataset)
  return builtIn?.foto_kredit || dataset.foto_kredit
}
