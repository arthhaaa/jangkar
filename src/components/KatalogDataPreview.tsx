import Link from 'next/link'
import { ArrowRight, Droplets, Map, MapPinned, Waves, Zap } from 'lucide-react'
import { KATALOG_DATA_DEFAULT } from '@/lib/katalog-data'

const icons = [Map, Waves, Droplets, MapPinned, Droplets, Zap]
const colors = ['icon-blue', 'icon-green', 'icon-orange', 'icon-teal', 'icon-blue', 'icon-orange']

export default function KatalogDataPreview() {
  return (
    <section className="article-section">
      <div className="article-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <div>
          <h2 style={{ marginBottom: 5 }}>Katalog Data Spasial</h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: 13 }}>Dataset yang digunakan pada peta dan fitur JANGKAR.</p>
        </div>
        <Link href="/katalog-data" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, color: '#b91c1c', fontSize: 14, fontWeight: 700, textDecoration: 'none' }}>
          Lihat selengkapnya <ArrowRight size={16} />
        </Link>
      </div>

      <div style={{ display: 'flex', gap: 20, overflowX: 'auto', paddingBottom: 18, scrollSnapType: 'x mandatory' }}>
        {KATALOG_DATA_DEFAULT.slice(0, 4).map((item, index) => {
          const Icon = icons[index]
          return <article key={item.id} className="article-card" style={{ minWidth: 280, maxWidth: 320, scrollSnapAlign: 'start', flexShrink: 0 }}>
            <div className={`article-image ${colors[index]}`} style={{ position: 'relative', overflow: 'hidden' }}><img src={item.foto} alt={`Foto ${item.judul}`} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/images/background.png' }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /><span className="article-icon" style={{ position: 'relative', zIndex: 1, color: '#fff', filter: 'drop-shadow(0 2px 5px rgba(0,0,0,.75))' }}><Icon size={34} /></span></div>
            <div className="article-content">
              <span style={{ color: '#b91c1c', fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>{item.kategori}</span>
              <h3>{item.judul}</h3>
              <p style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.deskripsi_singkat}</p>
              <Link href="/katalog-data" className="article-link link-red">Detail Dataset <ArrowRight size={14} /></Link>
            </div>
          </article>
        })}
      </div>
    </section>
  )
}
