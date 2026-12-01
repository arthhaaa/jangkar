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
}

export const KATALOG_DATA_DEFAULT: KatalogDataset[] = [
  { id: 'katalog-batas-wilayah', slug: 'batas-wilayah', judul: 'Batas Wilayah', kategori: 'Batas Wilayah', deskripsi_singkat: 'Batas administrasi kabupaten, kecamatan, dan desa untuk konteks analisis spasial.', tipe_geometri: 'Polygon / MultiPolygon', layer_key: 'batas_wilayah', geojson_endpoint: '/api/v1/peta/poligon-kecamatan dan /api/v1/peta/poligon-desa', foto: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80' },
  { id: 'katalog-embung', slug: 'embung', judul: 'Data Embung', kategori: 'Sumber Daya Air', deskripsi_singkat: 'Sebaran titik penampung air permukaan (embung) di Kabupaten Jember.', tipe_geometri: 'Point', layer_key: 'embung', geojson_endpoint: '/api/v1/peta/sebaran-embung', foto: 'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=900&q=80' },
  { id: 'katalog-kekeringan', slug: 'analisis-kekeringan', judul: 'Analisis Kekeringan', kategori: 'Kekeringan', deskripsi_singkat: 'Sebaran laporan dan indikator wilayah terdampak kekeringan.', tipe_geometri: 'Point / Polygon', layer_key: 'kekeringan', geojson_endpoint: '/api/v1/peta/sebaran-kekeringan', foto: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80' },
  { id: 'katalog-mata-air', slug: 'sumber-air', judul: 'Sumber Mata Air', kategori: 'Sumber Daya Air', deskripsi_singkat: 'Lokasi dan informasi sumber mata air sebagai data pendukung pemantauan.', tipe_geometri: 'Point', layer_key: 'mataAir', geojson_endpoint: '/api/v1/peta/sebaran-mata-air', foto: 'https://images.unsplash.com/photo-1548337138-e87d889cc369?auto=format&fit=crop&w=900&q=80' },
  { id: 'katalog-dropping-air', slug: 'lokasi-dropping-air', judul: 'Lokasi Dropping Air', kategori: 'Kegiatan Mitigasi', deskripsi_singkat: 'Sebaran permohonan dan lokasi kegiatan bantuan dropping air bersih.', tipe_geometri: 'Point', layer_key: 'droping', geojson_endpoint: '/api/v1/peta/sebaran-dropping-air', foto: 'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=900&q=80' },
  { id: 'katalog-geolistrik', slug: 'survei-geolistrik', judul: 'Survei Geolistrik', kategori: 'Survei', deskripsi_singkat: 'Lokasi dan data hasil survei geolistrik untuk identifikasi potensi air tanah.', tipe_geometri: 'Point', layer_key: 'geolistrik', geojson_endpoint: '/api/v1/survei-geolistrik dan /api/v1/peta/sebaran-mata-air', foto: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=900&q=80' },
]
