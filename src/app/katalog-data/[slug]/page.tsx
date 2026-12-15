'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, ArrowDownToLine, ArrowUpRight, Database, Layers3, Map, MapPin, ScanLine } from 'lucide-react'
import { resolveKatalogPhoto, resolveKatalogPhotoCredit, type KatalogDataset } from '@/lib/katalog-data'

const editorial: Record<string, { lead: string; paragraphs: string[]; points: string[]; reading: string; note: string }> = {
  'batas-wilayah': {
    lead: 'Batas administrasi memberi konteks lokasi untuk membaca laporan, merencanakan kegiatan, dan memahami sebaran data di Kabupaten Jember.',
    paragraphs: ['Dataset ini menyajikan geometri wilayah yang menjadi kerangka dasar peta JANGKAR. Pengguna dapat menelusuri batas kecamatan dan desa untuk mengetahui posisi suatu titik laporan terhadap wilayah administrasinya.', 'Di dalam peta, batas administrasi membantu membandingkan laporan antarwilayah dan memudahkan petugas mengenali cakupan kerja. Garis batas merupakan referensi visual; untuk kebutuhan penetapan batas hukum, tetap gunakan dokumen resmi instansi berwenang.'],
    points: ['Batas kabupaten dan kecamatan', 'Batas desa/kelurahan jika layer diaktifkan', 'Nama wilayah untuk membantu orientasi peta'],
    reading: 'Garis luar menunjukkan batas kabupaten, sedangkan poligon dan garis internal menunjukkan pembagian wilayah yang tersedia pada layer. Aktifkan batas kecamatan atau desa dari panel layer jika membutuhkan detail lebih lanjut.',
    note: 'Peta Jember pada gambar merupakan visualisasi batas administrasi, bukan foto udara.'
  },
  embung: {
    lead: 'Embung menyimpan air hujan dan limpasan permukaan agar dapat dimanfaatkan saat ketersediaan air menurun.',
    paragraphs: ['Katalog ini memuat lokasi embung yang tercatat sebagai sumber daya air pendukung di Kabupaten Jember. Informasi lokasi dapat membantu melihat kedekatan permukiman atau wilayah terdampak dengan tampungan air yang tersedia.', 'Data titik pada peta menunjukkan posisi fasilitas yang tercatat. Detail kapasitas, kondisi, dan status operasional mengikuti atribut yang disediakan oleh sumber data; keberadaan titik tidak dengan sendirinya memastikan embung sedang berfungsi atau memiliki air.'],
    points: ['Lokasi embung pada peta', 'Nama atau identitas fasilitas jika tersedia', 'Atribut kapasitas dan kondisi jika disediakan sumber data'],
    reading: 'Pilih titik embung pada peta untuk melihat atribut yang tersedia. Gunakan informasi kapasitas dan kondisi sebagai konteks awal, lalu konfirmasi kondisi aktual kepada pengelola lapangan.',
    note: 'Foto menampilkan contoh embung di Boyolali sebagai ilustrasi jenis fasilitas, bukan lokasi embung pada dataset Jember.'
  },
  'analisis-kekeringan': {
    lead: 'Data kekeringan menggabungkan laporan kejadian dan informasi analisis untuk membantu mengenali wilayah yang perlu mendapat perhatian.',
    paragraphs: ['Titik laporan menggambarkan lokasi aduan atau kebutuhan yang disampaikan warga. Analisis potensi kekeringan memberi konteks spasial tambahan berdasarkan klasifikasi pada layer analisis yang tersedia.', 'Kedua jenis informasi memiliki makna berbeda: laporan menggambarkan kejadian yang dilaporkan, sementara analisis menunjukkan potensi berdasarkan metode dan periode data. Gunakan bersama-sama untuk menyusun prioritas pemeriksaan, bukan sebagai pengganti verifikasi lapangan.'],
    points: ['Lokasi laporan kekeringan', 'Status dan waktu pelaporan bila tersedia', 'Layer analisis potensi kekeringan pada halaman peta analisis'],
    reading: 'Periksa legenda, periode, dan metode klasifikasi layer sebelum membandingkan tingkat potensi. Klik titik laporan untuk melihat keterangan dan status yang tersedia.',
    note: 'Foto kondisi tanah kering adalah ilustrasi dampak kekeringan di Wonogiri, bukan dokumentasi laporan Jember.'
  },
  'potensi-kekeringan': {
    lead: 'Peta potensi kekeringan menyajikan klasifikasi spasial untuk membantu mengenali variasi potensi kekeringan antarwilayah di Kabupaten Jember.',
    paragraphs: ['Berbeda dari titik laporan warga, layer ini berupa raster analisis yang menampilkan kelas potensi pada area peta. Setiap warna pada raster mewakili kelas yang dijelaskan dalam legenda analisis.', 'Peta dapat digunakan sebagai bahan awal untuk memahami pola sebaran dan menentukan area yang perlu ditinjau lebih lanjut. Hasil analisis bukan kepastian kejadian kekeringan dan perlu dibaca bersama periode data, metode klasifikasi, laporan terbaru, serta verifikasi lapangan.'],
    points: ['Raster klasifikasi potensi kekeringan', 'Legenda kelas, rentang nilai, dan warna', 'Tahun dan metode klasifikasi jika disertakan sumber data'],
    reading: 'Cocokkan warna pada peta dengan legenda kelas. Perhatikan rentang nilai, tahun, dan metode yang tercantum sebelum membandingkan wilayah atau menyusun prioritas.',
    note: 'Gambar utama menampilkan layer raster analisis potensi kekeringan dari peta JANGKAR.'
  },
  'sumber-air': {
    lead: 'Sumber mata air adalah salah satu titik penting untuk memahami ketersediaan air lokal dan keterhubungan warga dengan sumber air.',
    paragraphs: ['Dataset ini menunjukkan lokasi sumber mata air yang tercatat pada layanan peta. Sebaran titik dapat digunakan sebagai bahan orientasi awal saat mengkaji akses sumber air dan kebutuhan survei.', 'Kualitas, debit, dan keberlanjutan sumber dapat berubah menurut musim maupun kondisi setempat. Atribut yang tidak tercantum pada data tidak boleh diasumsikan; pemeriksaan langsung tetap diperlukan untuk keputusan teknis.'],
    points: ['Lokasi sumber mata air', 'Nama sumber dan wilayah administrasi jika tersedia', 'Informasi debit atau kondisi hanya jika tercatat pada atribut'],
    reading: 'Klik titik untuk menampilkan atribut yang ada. Bandingkan lokasi dengan permukiman dan laporan, lalu lakukan konfirmasi lapangan untuk menilai akses serta debit aktual.',
    note: 'Foto menunjukkan warga mengambil air dari sumber di Kecamatan Silo, Jember; foto bersifat konteks editorial dan bukan bukti atribut titik tertentu.'
  },
  'lokasi-dropping-air': {
    lead: 'Layer dropping air membantu melihat lokasi permohonan atau kegiatan penyaluran bantuan air bersih.',
    paragraphs: ['Informasi ini mendukung koordinasi antara laporan warga, keputusan admin, dan penugasan petugas. Pada detail titik, status dan volume hanya ditampilkan apabila tersedia dari data laporan.', 'Permohonan dan penyaluran merupakan tahapan yang berbeda. Status laporan perlu dibaca bersama catatan admin dan petugas agar peta tidak disalahartikan sebagai bukti bahwa bantuan sudah diterima warga.'],
    points: ['Titik permohonan atau lokasi penyaluran', 'Status proses laporan jika tersedia', 'Volume yang dimohon atau disalurkan jika tercatat'],
    reading: 'Klik titik untuk membaca status serta rincian yang tersedia. Perhatikan apakah data merujuk pada permohonan, persetujuan, atau penyaluran aktual.',
    note: 'Foto dokumentasi distribusi air dari ANTARA Jateng merupakan ilustrasi kegiatan, bukan dokumentasi penyaluran pada titik di Jember.'
  },
  'survei-geolistrik': {
    lead: 'Survei geolistrik membantu menyelidiki kondisi bawah permukaan untuk mendukung pencarian potensi air tanah.',
    paragraphs: ['Pengukuran geolistrik merekam respons kelistrikan bawah permukaan pada lintasan survei. Hasilnya digunakan oleh tenaga teknis untuk menafsirkan susunan lapisan tanah dan batuan, kemudian menentukan lokasi yang perlu diteliti lebih lanjut.', 'Titik survei bukan jaminan adanya air tanah pada kedalaman atau debit tertentu. Interpretasi perlu dibaca bersama laporan teknis, kondisi geologi, dan hasil pengeboran atau pengujian lanjutan bila tersedia.'],
    points: ['Lokasi atau lintasan survei yang tercatat', 'Informasi hasil survei sesuai atribut yang diunggah', 'Dokumentasi lapangan jika tersedia'],
    reading: 'Buka detail titik untuk melihat informasi survei. Perhatikan satuan, kedalaman, dan kesimpulan teknis yang tersedia; hasil harus ditafsirkan oleh tenaga yang kompeten.',
    note: 'Foto geolistrik memperlihatkan peralatan survei lapangan dari dokumentasi aplikasi.'
  },
}

type PotensiLegendItem = { kelas: number; warna?: string; label?: string; rentang_teks?: string; min?: number; max?: number; persentase?: number };
type PotensiData = { legenda?: PotensiLegendItem[]; tahun?: string | number; metode_klasifikasi?: string };

export default function KatalogDetailPage() {
  const params = useParams<{ slug: string }>()
  const [dataset, setDataset] = useState<KatalogDataset | null>(null)
  const [loading, setLoading] = useState(true)
  const [potensiData, setPotensiData] = useState<PotensiData | null>(null)
  useEffect(() => {
    let active = true
    fetch('/api/katalog', { cache: 'no-store' }).then((response) => response.json()).then((json) => {
      const rows = Array.isArray(json?.data) ? json.data : []
      if (active) setDataset(rows.find((item: KatalogDataset) => item.slug === params.slug || String(item.id) === params.slug) || null)
    }).catch(() => { if (active) setDataset(null) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [params.slug])

  useEffect(() => {
    if (params.slug !== 'potensi-kekeringan') return
    fetch('/api/peta/potensi-kekeringan', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((json) => setPotensiData(json?.success ? json.data : null))
      .catch(() => setPotensiData(null))
  }, [params.slug])

  if (loading) return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#64748b' }}>Memuat artikel dataset…</main>
  if (!dataset) return <main style={{ padding: 40, color: '#475569' }}>Dataset tidak ditemukan. <Link href="/katalog-data">Kembali ke katalog</Link></main>
  const article = editorial[dataset.slug] || {
    lead: dataset.deskripsi_singkat,
    paragraphs: [`${dataset.judul} merupakan salah satu dataset spasial yang digunakan untuk mendukung pemantauan dan analisis di JANGKAR. Informasi pada halaman ini menjelaskan tujuan umum serta sumber data yang ditampilkan.`, 'Rincian atribut mengikuti struktur data yang disediakan oleh pengelola dataset. Periksa informasi pada peta dan lakukan konfirmasi kepada pemilik data jika dibutuhkan untuk keputusan operasional.'],
    points: ['Lokasi atau geometri sesuai jenis data', 'Atribut deskriptif jika tersedia pada sumber', 'Cakupan Kabupaten Jember sesuai data yang dipublikasikan'],
    reading: 'Gunakan peta untuk melihat posisi dan atribut yang tersedia. Informasi dapat berbeda tingkat kelengkapannya menurut dataset.',
    note: 'Gunakan foto yang disediakan oleh pengelola dataset sebagai dokumentasi utama.'
  }

  return <main className="catalog-detail-page"><div className="catalog-detail-shell">
    <Link href="/katalog-data" className="catalog-detail-back"><ArrowLeft size={17} /> Kembali ke katalog data spasial</Link>
    <header className="catalog-detail-heading">
      <span className="catalog-detail-category"><Database size={15} /> {dataset.kategori}</span>
      <h1>{dataset.judul}</h1>
      <p>{dataset.deskripsi_singkat}</p>
    </header>

    <section className="catalog-detail-hero">
      <img src={resolveKatalogPhoto(dataset)} alt={`Visual ${dataset.judul}`} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/images/background.png' }} style={{ objectFit: ['batas-wilayah', 'potensi-kekeringan'].includes(dataset.slug) ? 'contain' : 'cover' }} />
      <div className="catalog-detail-hero-copy">
        <span className="catalog-detail-eyebrow">MENGENAL DATA</span>
        <h2>{article.lead}</h2>
        <div className="catalog-detail-actions">
          <a href={`/api/katalog/download?slug=${encodeURIComponent(dataset.slug)}`} className="catalog-detail-primary"><ArrowDownToLine size={17} /> {dataset.slug === 'potensi-kekeringan' ? 'Unduh raster PNG' : 'Unduh GeoJSON'}</a>
          <Link href={dataset.slug === 'potensi-kekeringan' ? '/peta/potensi-kekeringan' : `/peta?layer=${encodeURIComponent(dataset.layer_key)}`} className="catalog-detail-secondary"><Map size={17} /> Lihat di peta</Link>
        </div>
        <small>{dataset.slug === 'potensi-kekeringan' ? 'Format raster PNG · legenda dan tahun analisis tersedia di halaman ini' : 'Format GeoJSON · dapat dibuka dengan QGIS dan perangkat GIS lain'}</small>
      </div>
    </section>
    <p className="catalog-detail-photo-credit">{resolveKatalogPhotoCredit(dataset) || article.note}</p>

    <div className="catalog-detail-content">
      <article className="catalog-detail-article">
        <section><h2>Tentang dataset ini</h2>{article.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</section>
        <section><h2>Informasi yang tersedia</h2><ul>{article.points.map((point) => <li key={point}>{point}</li>)}</ul></section>
        {dataset.slug === 'potensi-kekeringan' && Array.isArray(potensiData?.legenda) && <section><h2>Legenda potensi kekeringan</h2><p>Legenda berikut mengikuti klasifikasi yang disediakan layer peta.</p><div className="catalog-potensi-legend">{potensiData.legenda.map((item, index) => <div key={`${item.kelas}-${index}`}><span style={{ background: item.warna || '#cbd5e1' }} /><strong>{item.label || `Kelas ${item.kelas}`}</strong><small>{item.rentang_teks || `${item.min ?? ''} – ${item.max ?? ''}`} {item.persentase != null ? `· ${item.persentase}%` : ''}</small></div>)}</div></section>}
        <section className="catalog-detail-reading"><h2>Cara membaca data</h2><p>{article.reading}</p></section>
        <section><h2>Pemanfaatan dan batasan</h2><p>Gunakan dataset ini sebagai bahan belajar dan eksplorasi awal. Periksa atribut, cakupan, dan keterbatasan data sebelum menggunakannya untuk analisis atau pengambilan keputusan. Saat tersedia, bandingkan hasil peta dengan informasi lapangan dan sumber resmi terkait.</p></section>
      </article>
      <aside className="catalog-detail-facts"><h2>Ringkasan dataset</h2>
        <Info icon={<ScanLine size={17} />} label="Jenis geometri" value={dataset.tipe_geometri} />
        <Info icon={<Layers3 size={17} />} label="Nama layer" value={dataset.layer_key} />
        <Info icon={<MapPin size={17} />} label="Cakupan" value="Kabupaten Jember" />
        <Info icon={<Database size={17} />} label="Endpoint sumber" value={dataset.geojson_endpoint} />
        {dataset.slug === 'potensi-kekeringan' && potensiData?.tahun && <Info icon={<Database size={17} />} label="Tahun analisis" value={String(potensiData.tahun)} />}
        {dataset.slug === 'potensi-kekeringan' && potensiData?.metode_klasifikasi && <Info icon={<Layers3 size={17} />} label="Metode klasifikasi" value={potensiData.metode_klasifikasi} />}
        <div className="catalog-detail-download-box"><strong>Pelajari datanya lebih lanjut</strong><p>{dataset.slug === 'potensi-kekeringan' ? 'Unduh gambar raster peta potensi kekeringan. Informasi kelas, metode, dan cakupan ada pada halaman ini.' : 'Unduh file GeoJSON untuk melihat geometri dan atribut dataset di perangkat Anda.'}</p><a href={`/api/katalog/download?slug=${encodeURIComponent(dataset.slug)}`}><ArrowDownToLine size={16} /> {dataset.slug === 'potensi-kekeringan' ? 'Unduh raster PNG' : 'Unduh dataset'}</a></div>
      </aside>
    </div>
    <footer className="catalog-detail-footer"><span>JANGKAR · Katalog Data Spasial</span><Link href="/katalog-data">Jelajahi dataset lainnya <ArrowUpRight size={15} /></Link></footer>
  </div></main>
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div style={{ display: 'grid', gridTemplateColumns: '22px minmax(0,1fr)', gap: '2px 8px', alignItems: 'start' }}><span style={{ gridRow: 'span 2', color: '#b91c1c', paddingTop: 2 }}>{icon}</span><span style={{ color: '#64748b', fontSize: 11 }}>{label}</span><strong style={{ color: '#334155', fontSize: 12, lineHeight: 1.5, overflowWrap: 'anywhere', fontWeight: 650 }}>{value}</strong></div>
}
