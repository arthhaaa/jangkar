'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Database, Search } from 'lucide-react'
import { KATALOG_DATA_DEFAULT, type KatalogDataset } from '@/lib/katalog-data'

const valueOf = (row: any, ...keys: string[]) => {
  for (const key of keys) {
    const value = row?.[key]
    if (value !== undefined && value !== null && String(value).trim()) return String(value)
  }
  return '-'
}

export default function KatalogDataPage() {
  const [datasets, setDatasets] = useState<KatalogDataset[]>(KATALOG_DATA_DEFAULT)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('default')

  useEffect(() => {
    let active = true
    fetch('/api/katalog', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return
        const payload = await response.json()
        const rows = Array.isArray(payload?.data) ? payload.data : []
        if (!active || !rows.length) return
        setDatasets(rows)
        setSource(payload.source || 'backend')
      })
      .catch((error) => console.error('Gagal mengambil katalog data:', error))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return datasets
    return datasets.filter((item: any) => [item.judul, item.kategori, item.deskripsi_singkat, item.geojson_endpoint, item.layer_key]
      .some((value) => String(value ?? '').toLowerCase().includes(query)))
  }, [datasets, search])

  return (
    <main style={{ minHeight: '100vh', padding: '42px 22px 64px', background: '#f8fafc' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto' }}>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 20, color: '#475569', textDecoration: 'none', fontWeight: 650 }}>
          <ArrowLeft size={17} /> Kembali
        </Link>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 22 }}>
          <div style={{ display: 'grid', placeItems: 'center', width: 48, height: 48, flexShrink: 0, borderRadius: 14, background: '#fee2e2', color: '#b91c1c' }}><Database size={24} /></div>
          <div>
            <h1 style={{ margin: '0 0 7px', color: '#172033', fontSize: 'clamp(25px, 4vw, 36px)' }}>Katalog Data Spasial</h1>
            <p style={{ maxWidth: 760, margin: 0, color: '#64748b', lineHeight: 1.65 }}>Daftar dataset dan layanan API yang digunakan JANGKAR untuk menampilkan batas wilayah, sumber air, laporan, dan hasil survei pada peta.</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 9, maxWidth: 460, marginBottom: 18, padding: '10px 13px', border: '1px solid #cbd5e1', borderRadius: 10, background: '#fff' }}>
          <Search size={17} color="#64748b" />
          <input aria-label="Cari dataset" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, kategori, atau endpoint API" style={{ width: '100%', border: 0, outline: 0, fontSize: 14 }} />
        </div>

        <div style={{ marginBottom: 12, color: '#64748b', fontSize: 13 }}>
          {loading ? 'Memuat katalog…' : `${filtered.length} dataset${source === 'default' ? ' · katalog bawaan aplikasi' : ' · katalog dari server'}`}
        </div>

        {filtered.length === 0 ? <div style={{ padding: 36, border: '1px dashed #cbd5e1', borderRadius: 14, background: '#fff', textAlign: 'center', color: '#64748b' }}>Dataset tidak ditemukan.</div> :
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
            {filtered.map((item: any, index) => (
              <article key={item.id ?? item.slug ?? index} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, padding: 20, border: '1px solid #e2e8f0', borderRadius: 15, background: '#fff', boxShadow: '0 5px 18px rgba(15,23,42,.045)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <span style={{ padding: '5px 9px', borderRadius: 999, background: '#fff1f2', color: '#9f1239', fontSize: 11, fontWeight: 800 }}>{valueOf(item, 'kategori')}</span>
                  <span style={{ color: '#94a3b8', fontSize: 12 }}>Dataset {String(index + 1).padStart(2, '0')}</span>
                </div>
                <img src={item.foto || KATALOG_DATA_DEFAULT[index % KATALOG_DATA_DEFAULT.length]?.foto} alt={`Foto ${valueOf(item, 'judul', 'nama')}`} loading="lazy" onError={(event) => {
                  const image = event.currentTarget
                  const fallback = KATALOG_DATA_DEFAULT.find((dataset) => dataset.layer_key === item.layer_key || dataset.slug === item.slug)?.foto || KATALOG_DATA_DEFAULT[index % KATALOG_DATA_DEFAULT.length]?.foto
                  if (!image.dataset.fallback && fallback && image.src !== new URL(fallback, window.location.href).href) {
                    image.dataset.fallback = 'true'
                    image.src = fallback
                  } else {
                    image.onerror = null
                    image.src = '/images/background.png'
                  }
                }} style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 10, background: '#e2e8f0' }} />
                <h2 style={{ margin: 0, color: '#172033', fontSize: 19 }}>{valueOf(item, 'judul', 'nama')}</h2>
                <p style={{ minHeight: 44, margin: 0, color: '#64748b', fontSize: 13, lineHeight: 1.6 }}>{valueOf(item, 'deskripsi_singkat', 'deskripsi', 'keterangan')}</p>
                <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc' }}>
                  <div style={{ marginBottom: 7, color: '#64748b', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>Informasi layanan</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '82px minmax(0,1fr)', gap: '6px 10px', fontSize: 12 }}>
                    <strong style={{ color: '#475569' }}>Geometri</strong><span style={{ color: '#334155' }}>{valueOf(item, 'tipe_geometri', 'tipe')}</span>
                    <strong style={{ color: '#475569' }}>Layer</strong><code style={{ color: '#334155', overflowWrap: 'anywhere' }}>{valueOf(item, 'layer_key')}</code>
                    <strong style={{ color: '#475569' }}>Endpoint</strong><code style={{ color: '#334155', overflowWrap: 'anywhere' }}>{valueOf(item, 'geojson_endpoint', 'endpoint')}</code>
                  </div>
                </div>
                <Link href="/peta" style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', gap: 7, marginTop: 'auto', padding: '10px 14px', borderRadius: 9, background: '#b91c1c', color: '#fff', fontSize: 13, fontWeight: 750, textDecoration: 'none' }}>
                  Lihat pada Peta <Database size={15} />
                </Link>
              </article>
            ))}
          </div>}
      </div>
    </main>
  )
}
