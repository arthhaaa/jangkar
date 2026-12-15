'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowDownToLine, Database, Search, Plus, Pencil, Trash2, X, UploadCloud } from 'lucide-react'
import { KATALOG_DATA_DEFAULT, resolveKatalogPhoto, type KatalogDataset } from '@/lib/katalog-data'
import { toApiErrorInfo } from '@/lib/api-error-info';


const valueOf = (row: any, ...keys: string[]) => {
  for (const key of keys) {
    const value = row?.[key]
    if (value !== undefined && value !== null && String(value).trim()) return String(value)
  }
  return '-'
}

const getDatasetOwnerId = (dataset: any) => {
  const owner = dataset?.pemilik ?? dataset?.pengunggah ?? dataset?.uploaded_by ?? dataset?.created_by ?? dataset?.user ?? dataset?.owner
  const value = dataset?.id_user ?? dataset?.user_id ?? dataset?.uploader_id ?? dataset?.pengunggah_id ?? dataset?.created_by_id
    ?? (typeof owner === 'object' ? owner?.id ?? owner?.id_user ?? owner?.user_id : owner)
  return value == null ? '' : String(value)
}

export default function KatalogDataPage() {
  const [datasets, setDatasets] = useState<KatalogDataset[]>(KATALOG_DATA_DEFAULT)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('default')
  const [loggedIn, setLoggedIn] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [editing, setEditing] = useState<any | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')
  const emptyForm = { judul: '', slug: '', kategori: '', deskripsi_singkat: '', tipe_geometri: '', layer_key: '', geojson_endpoint: '', foto: '', sumber_data: '', tahun_data: '', lisensi: '', catatan: '' }
  const [form, setForm] = useState(emptyForm)
  const [datasetFile, setDatasetFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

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

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return
        const payload = await response.json()
        setCurrentUser(payload?.data ?? payload?.user ?? payload)
        setLoggedIn(true)
      })
      .catch(() => { setCurrentUser(null); setLoggedIn(false) })
  }, [])

  const currentUserId = currentUser?.id ?? currentUser?.id_user ?? currentUser?.user_id
  const currentUserEmail = String(currentUser?.email ?? '').trim().toLowerCase()
  const isDatasetOwner = (dataset: any) => {
    const ownerId = getDatasetOwnerId(dataset)
    if (ownerId && currentUserId != null) return ownerId === String(currentUserId)
    const owner = dataset?.pemilik ?? dataset?.pengunggah ?? dataset?.uploaded_by ?? dataset?.created_by ?? dataset?.user ?? dataset?.owner
    const ownerEmail = typeof owner === 'object' ? owner?.email : dataset?.email_pengunggah
    return Boolean(currentUserEmail && ownerEmail && currentUserEmail === String(ownerEmail).trim().toLowerCase())
  }

  const saveDataset = async (event: React.FormEvent) => {
    event.preventDefault()
    const payload = new FormData()
    Object.entries(form).forEach(([key, value]) => payload.append(key, value))
    if (editing) payload.append('id', String(editing.id ?? editing.slug))
    if (datasetFile) payload.append('file_data', datasetFile)
    try {
      setSaving(true)
      const response = await fetch('/api/katalog', { method: editing ? 'PUT' : 'POST', body: payload })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Gagal menyimpan dataset.')
      const refresh = await fetch('/api/katalog', { cache: 'no-store' }).then((res) => res.json())
      setDatasets(Array.isArray(refresh.data) ? refresh.data : datasets)
      setEditing(null); setFormOpen(false); setForm(emptyForm); setDatasetFile(null); setMessage('Dataset berhasil disimpan.')
    } catch (error) {
    const apiError = toApiErrorInfo(error); setMessage(apiError.message || 'Gagal menyimpan dataset.') }
    finally { setSaving(false) }
  }

  const deleteDataset = async (item: any) => {
    try {
      const itemId = item.id ?? item.slug
      const response = await fetch(`/api/katalog?id=${encodeURIComponent(itemId)}`, { method: 'DELETE' })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Gagal menghapus dataset.')
      setDatasets((current) => current.filter((row) => (row.id ?? row.slug) !== itemId)); setMessage('Dataset berhasil dihapus.')
    } catch (error) {
    const apiError = toApiErrorInfo(error); setMessage(apiError.message || 'Gagal menghapus dataset.') }
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return datasets
    return datasets.filter((item: any) => [item.judul, item.kategori, item.deskripsi_singkat, item.geojson_endpoint, item.layer_key]
      .some((value) => String(value ?? '').toLowerCase().includes(query)))
  }, [datasets, search])

  return (
    <main style={{ minHeight: '100vh', padding: '48px 24px 72px', background: 'linear-gradient(180deg,#f8fafc 0%,#f1f5f9 100%)' }}>
      <div style={{ maxWidth: 1360, margin: '0 auto' }}>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 20, color: '#475569', textDecoration: 'none', fontWeight: 650 }}>
          <ArrowLeft size={17} /> Kembali
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 26, padding: '24px 26px', border: '1px solid #e2e8f0', borderRadius: 20, background: 'linear-gradient(120deg,#fff 0%,#fff7f7 100%)', boxShadow: '0 10px 30px rgba(15,23,42,.05)' }}>
          <div style={{ display: 'grid', placeItems: 'center', width: 58, height: 58, flexShrink: 0, borderRadius: 17, background: '#fee2e2', color: '#b91c1c' }}><Database size={27} /></div>
          <div>
            <h1 style={{ margin: '0 0 7px', color: '#172033', fontSize: 'clamp(25px, 4vw, 36px)' }}>Katalog Data Spasial</h1>
            <p style={{ maxWidth: 760, margin: 0, color: '#64748b', lineHeight: 1.65 }}>Daftar dataset dan layanan API yang digunakan JANGKAR untuk menampilkan batas wilayah, sumber air, laporan, dan hasil survei pada peta.</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 9, maxWidth: 560, marginBottom: 18, padding: '12px 15px', border: '1px solid #dbe2ea', borderRadius: 12, background: '#fff', boxShadow: '0 4px 12px rgba(15,23,42,.035)' }}>
          <Search size={17} color="#64748b" />
          <input aria-label="Cari dataset" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, kategori, atau endpoint API" style={{ width: '100%', border: 0, outline: 0, fontSize: 14 }} />
        </div>

        <div style={{ marginBottom: 12, color: '#64748b', fontSize: 13 }}>
          {loading ? 'Memuat katalog…' : `${filtered.length} dataset${source === 'default' ? ' · katalog bawaan aplikasi' : ' · katalog dari server'}`}
        </div>
        {loggedIn ? <button type="button" onClick={() => { setEditing(null); setFormOpen(true); setForm(emptyForm); setDatasetFile(null); setMessage('') }} style={{ display: 'inline-flex', gap: 7, alignItems: 'center', marginBottom: 16, padding: '10px 14px', border: 0, borderRadius: 9, color: '#fff', background: '#b91c1c', fontWeight: 700, cursor: 'pointer' }}><Plus size={16} /> Ajukan dataset</button> : <Link href="/auth/login?next=%2Fkatalog-data" style={{ display: 'inline-flex', gap: 7, alignItems: 'center', marginBottom: 16, padding: '10px 14px', borderRadius: 9, color: '#fff', background: '#b91c1c', fontWeight: 700, textDecoration: 'none' }}><Plus size={16} /> Masuk untuk ajukan dataset</Link>}
        {message && <p role="status" style={{ color: '#475569' }}>{message}</p>}
        {formOpen && <form onSubmit={saveDataset} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,280px),1fr))', gap: 14, marginBottom: 20, padding: 20, border: '1px solid #e2e8f0', borderRadius: 16, background: '#fff', boxShadow: '0 8px 25px rgba(15,23,42,.06)' }}>
          <div style={{ gridColumn: '1/-1', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div><h2 style={{ margin: '0 0 5px', color: '#172033', fontSize: 19 }}>{editing ? 'Ubah dataset spasial' : 'Ajukan dataset spasial'}</h2><p style={{ margin: 0, color: '#64748b', fontSize: 13, lineHeight: 1.5 }}>Lengkapi informasi dataset dan lampirkan berkasnya. Data yang diajukan belum otomatis ditampilkan pada peta.</p></div>
            <button type="button" aria-label="Tutup formulir" onClick={() => { setFormOpen(false); setEditing(null); setDatasetFile(null) }} style={{ display: 'grid', placeItems: 'center', width: 34, height: 34, flexShrink: 0, border: '1px solid #e2e8f0', borderRadius: 9, background: '#fff', color: '#64748b', cursor: 'pointer' }}><X size={17} /></button>
          </div>
          <label style={fieldStyle}>Nama dataset *<input required value={form.judul} onChange={(event) => setForm((current) => ({ ...current, judul: event.target.value, slug: current.slug || event.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') }))} placeholder="Contoh: Sebaran sumur bor Desa Suci" style={inputStyle} /></label>
          <label style={fieldStyle}>Kategori *<select required value={form.kategori} onChange={(event) => setForm((current) => ({ ...current, kategori: event.target.value }))} style={inputStyle}><option value="">Pilih kategori</option><option>Sumber Daya Air</option><option>Kekeringan</option><option>Lingkungan</option><option>Infrastruktur</option><option>Lainnya</option></select></label>
          <label style={{ ...fieldStyle, gridColumn: '1/-1' }}>Deskripsi dataset *<textarea required rows={3} value={form.deskripsi_singkat} onChange={(event) => setForm((current) => ({ ...current, deskripsi_singkat: event.target.value }))} placeholder="Jelaskan isi, cakupan wilayah, dan kegunaan data" style={{ ...inputStyle, resize: 'vertical' }} /></label>
          <label style={fieldStyle}>Jenis geometri *<select required value={form.tipe_geometri} onChange={(event) => setForm((current) => ({ ...current, tipe_geometri: event.target.value }))} style={inputStyle}><option value="">Pilih jenis data</option><option>Point</option><option>LineString</option><option>Polygon</option><option>Raster</option><option>Campuran</option></select></label>
          <label style={fieldStyle}>Nama layer / identitas data<input required value={form.layer_key} onChange={(event) => setForm((current) => ({ ...current, layer_key: event.target.value }))} placeholder="Contoh: sumur_bor_suci" style={inputStyle} /></label>
          <label style={fieldStyle}>Sumber data<input value={form.sumber_data} onChange={(event) => setForm((current) => ({ ...current, sumber_data: event.target.value }))} placeholder="Instansi atau pemilik data" style={inputStyle} /></label>
          <label style={fieldStyle}>Tahun / periode data<input value={form.tahun_data} onChange={(event) => setForm((current) => ({ ...current, tahun_data: event.target.value }))} placeholder="Contoh: 2024 atau 2022–2024" style={inputStyle} /></label>
          <label style={fieldStyle}>Lisensi / izin penggunaan<input value={form.lisensi} onChange={(event) => setForm((current) => ({ ...current, lisensi: event.target.value }))} placeholder="Contoh: terbuka untuk publik" style={inputStyle} /></label>
          <label style={fieldStyle}>Endpoint data (opsional)<input value={form.geojson_endpoint} onChange={(event) => setForm((current) => ({ ...current, geojson_endpoint: event.target.value }))} placeholder="URL layanan data jika tersedia" style={inputStyle} /></label>
          <label style={{ ...fieldStyle, gridColumn: '1/-1' }}>Berkas spasial {editing ? '(opsional jika tidak diganti)' : '*'}
            <span style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6, padding: 14, border: '1px dashed #94a3b8', borderRadius: 10, background: '#f8fafc', color: '#475569' }}><UploadCloud size={20} color="#b91c1c" /><span style={{ flex: 1, minWidth: 0, fontSize: 12 }}>{datasetFile ? `${datasetFile.name} · ${(datasetFile.size / (1024 * 1024)).toFixed(1)} MB` : 'Pilih GeoJSON, ZIP Shapefile, KML, CSV, GeoPackage, atau GeoTIFF'}</span><input required={!editing} type="file" accept=".geojson,.json,.zip,.kml,.csv,.gpkg,.tif,.tiff" onChange={(event) => setDatasetFile(event.target.files?.[0] || null)} style={{ maxWidth: 220, fontSize: 11 }} /></span>
          </label>
          <label style={{ ...fieldStyle, gridColumn: '1/-1' }}>Catatan tambahan<textarea rows={2} value={form.catatan} onChange={(event) => setForm((current) => ({ ...current, catatan: event.target.value }))} placeholder="Informasi proyeksi koordinat, atribut, atau batasan data" style={{ ...inputStyle, resize: 'vertical' }} /></label>
          <div style={{ gridColumn: '1/-1', display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}><button type="button" onClick={() => { setFormOpen(false); setEditing(null); setDatasetFile(null) }} style={{ padding: '10px 15px', border: '1px solid #cbd5e1', borderRadius: 9, background: '#fff', color: '#475569', fontWeight: 650, cursor: 'pointer' }}>Batal</button><button type="submit" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 16px', border: 0, borderRadius: 9, background: saving ? '#94a3b8' : '#0f766e', color: '#fff', fontWeight: 750, cursor: saving ? 'wait' : 'pointer' }}><UploadCloud size={16} />{saving ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Kirim dataset'}</button></div>
        </form>}

        {filtered.length === 0 ? <div style={{ padding: 36, border: '1px dashed #cbd5e1', borderRadius: 14, background: '#fff', textAlign: 'center', color: '#64748b' }}>Dataset tidak ditemukan.</div> :
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 16 }}>
            {filtered.map((item: any, index) => (
              <article key={item.id ?? item.slug ?? index} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, padding: 20, border: '1px solid #e2e8f0', borderRadius: 15, background: '#fff', boxShadow: '0 5px 18px rgba(15,23,42,.045)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <span style={{ padding: '5px 9px', borderRadius: 999, background: '#fff1f2', color: '#9f1239', fontSize: 11, fontWeight: 800 }}>{valueOf(item, 'kategori')}</span>
                  <span style={{ color: '#94a3b8', fontSize: 12 }}>Dataset {String(index + 1).padStart(2, '0')}</span>
                </div>
                <img src={resolveKatalogPhoto(item)} alt={`Foto ${valueOf(item, 'judul', 'nama')}`} loading="lazy" onError={(event) => {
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
                    {(item.sumber_data || item.sumber) && <><strong style={{ color: '#475569' }}>Sumber</strong><span style={{ color: '#334155' }}>{valueOf(item, 'sumber_data', 'sumber')}</span></>}
                    {(item.tahun_data || item.periode) && <><strong style={{ color: '#475569' }}>Periode</strong><span style={{ color: '#334155' }}>{valueOf(item, 'tahun_data', 'periode')}</span></>}
                    {(item.nama_file || item.file_name || item.file_data) && <><strong style={{ color: '#475569' }}>Berkas</strong><span style={{ color: '#334155', overflowWrap: 'anywhere' }}>{valueOf(item, 'nama_file', 'file_name', 'file_data')}</span></>}
                  </div>
                </div>
                <Link href={`/katalog-data/${encodeURIComponent(item.slug || item.id)}`} style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', gap: 7, marginTop: 'auto', padding: '10px 14px', borderRadius: 9, background: '#b91c1c', color: '#fff', fontSize: 13, fontWeight: 750, textDecoration: 'none' }}>
                  Detail dataset <Database size={15} />
                </Link>
                <a href={`/api/katalog/download?slug=${encodeURIComponent(item.slug || '')}`} style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', gap: 7, padding: '9px 12px', border: '1px solid #d7c9bb', borderRadius: 9, color: '#704231', background: '#fbf8f2', fontSize: 12, fontWeight: 750, textDecoration: 'none' }}>
                  {item.slug === 'potensi-kekeringan' ? 'Unduh raster PNG' : 'Unduh GeoJSON'} <ArrowDownToLine size={15} />
                </a>
                {loggedIn && isDatasetOwner(item) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 4, paddingTop: 12, borderTop: '1px solid #eef2f7' }}>
                  <button type="button" onClick={() => { setEditing(item); setFormOpen(true); setDatasetFile(null); setMessage(''); setForm({ ...emptyForm, judul: item.judul || '', slug: item.slug || '', kategori: item.kategori || '', deskripsi_singkat: item.deskripsi_singkat || '', tipe_geometri: item.tipe_geometri || '', layer_key: item.layer_key || '', geojson_endpoint: item.geojson_endpoint || '', foto: item.foto || '', sumber_data: item.sumber_data || '', tahun_data: item.tahun_data || '', lisensi: item.lisensi || '', catatan: item.catatan || '' }) }} style={cardActionStyle}><Pencil size={15} /> Ubah dataset</button>
                  <button type="button" onClick={() => void deleteDataset(item)} style={{ ...cardActionStyle, color: '#b91c1c', borderColor: '#fecaca', background: '#fff7f7' }}><Trash2 size={15} /> Hapus</button>
                </div>}
              </article>
            ))}
          </div>}
      </div>
    </main>
  )
}

const inputStyle: React.CSSProperties = { boxSizing: 'border-box', width: '100%', marginTop: 6, padding: '10px 11px', border: '1px solid #cbd5e1', borderRadius: 9, background: '#fff', color: '#1e293b', fontSize: 13 }
const fieldStyle: React.CSSProperties = { display: 'block', minWidth: 0, color: '#334155', fontSize: 12, fontWeight: 700 }
const cardActionStyle: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 9, background: '#fff', color: '#334155', fontSize: 12, fontWeight: 700, cursor: 'pointer' }
