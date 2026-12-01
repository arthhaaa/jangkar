'use client'

import { useEffect, useState, type CSSProperties } from 'react'

const sections = [
  { src: '/images/geolistrik-1.jpg', title: 'Penampang 1', scale: 'Skala pada gambar: 0,2–1,8' },
  { src: '/images/geolistrik-2.jpg', title: 'Penampang 2', scale: 'Skala pada gambar: 0,3–1,8' },
  { src: '/images/geolistrik-3.jpg', title: 'Penampang 3', scale: 'Skala pada gambar: 25–113' },
]

const colorMeanings = [
  { color: '#7020d8', name: 'Ungu tua', level: 'Nilai terendah pada skala', meaning: 'Dapat menunjukkan material sangat konduktif, misalnya lempung atau material jenuh air. Air dengan kandungan mineral terlarut tinggi juga dapat memberi respons rendah.' },
  { color: '#1738e8', name: 'Biru tua', level: 'Resistivitas rendah', meaning: 'Sering berkaitan dengan material konduktif dan/atau jenuh air. Perlu dibedakan dengan lempung dan pengaruh salinitas.' },
  { color: '#16b9ed', name: 'Biru muda–sian', level: 'Rendah hingga menengah', meaning: 'Dapat menandai perubahan menuju lapisan dengan resistivitas lebih tinggi atau sedimen yang lebih berpasir.' },
  { color: '#16d34a', name: 'Hijau', level: 'Menengah', meaning: 'Respons peralihan; dapat berasal dari campuran material, kadar air, porositas, dan komposisi mineral yang berbeda.' },
  { color: '#e9e51a', name: 'Kuning', level: 'Menengah hingga tinggi', meaning: 'Lebih resistif dibanding zona biru pada skala yang sama; dapat berkaitan dengan material lebih kasar atau lebih sedikit jenuh air.' },
  { color: '#f04422', name: 'Jingga–merah', level: 'Nilai tertinggi pada skala', meaning: 'Dapat berkaitan dengan material kering, pasir atau kerikil, maupun batuan kompak. Interpretasi tetap perlu data geologi setempat.' },
]

export default function GeolistrikInfo() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isImageOpen, setIsImageOpen] = useState(false)
  const activeSection = sections[activeIndex]
  const showPrevious = () => setActiveIndex((index) => (index - 1 + sections.length) % sections.length)
  const showNext = () => setActiveIndex((index) => (index + 1) % sections.length)

  useEffect(() => {
    if (!isImageOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsImageOpen(false)
      if (event.key === 'ArrowLeft') setActiveIndex((index) => (index - 1 + sections.length) % sections.length)
      if (event.key === 'ArrowRight') setActiveIndex((index) => (index + 1) % sections.length)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isImageOpen])

  return (
    <section style={{ padding: 'clamp(42px, 6vw, 76px) 6%', background: 'linear-gradient(180deg, #f8fbfa 0%, #eef6f4 100%)', borderTop: '1px solid #e5efec', borderBottom: '1px solid #e5efec' }}>
      <div style={{ maxWidth: 1160, margin: '0 auto' }}>
        <header style={{ maxWidth: 790, margin: '0 auto 32px', textAlign: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 11px', borderRadius: 999, background: '#dff3ee', color: '#0f766e', fontSize: 11, fontWeight: 800, letterSpacing: '.08em' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#0f766e' }} /> HASIL SURVEI GEOLISTRIK
          </span>
          <h2 style={{ margin: '16px 0 12px', color: '#183b3b', fontSize: 'clamp(27px, 3vw, 38px)', lineHeight: 1.18, letterSpacing: '-.025em' }}>Membaca warna penampang bawah tanah</h2>
          <p style={{ margin: 0, color: '#526466', fontSize: 15, lineHeight: 1.8 }}>Geolistrik mengukur resistivitas material bawah permukaan. Warna pada penampang menunjukkan nilai relatif sesuai skala di samping masing-masing hasil. Zona dengan nilai berbeda membantu memperlihatkan perubahan lapisan, tetapi tidak langsung memastikan jenis material atau keberadaan air.</p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 390px), 1fr))', alignItems: 'start', gap: 22 }}>
          <figure style={{ minWidth: 0, margin: 0, overflow: 'hidden', border: '1px solid #d9e7e3', borderRadius: 20, background: '#fff', boxShadow: '0 14px 38px rgba(31,75,70,.09)' }}>
            <div style={{ position: 'relative', display: 'grid', placeItems: 'center', height: 'clamp(390px, 60vh, 570px)', padding: 14, background: '#e9efed' }}>
              <button type="button" onClick={() => setIsImageOpen(true)} aria-label={`Perbesar ${activeSection.title}`} title="Klik untuk melihat gambar penuh" style={{ display: 'grid', placeItems: 'center', width: '100%', height: '100%', padding: 0, border: 0, background: 'transparent', cursor: 'zoom-in' }}>
                <img src={activeSection.src} alt={`${activeSection.title}, penampang resistivitas hasil survei geolistrik`} style={{ display: 'block', width: 'auto', height: 'auto', maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 8 }} />
              </button>
              <span style={{ position: 'absolute', right: 22, bottom: 22, padding: '7px 10px', border: '1px solid rgba(255,255,255,.8)', borderRadius: 999, background: 'rgba(255,255,255,.92)', color: '#315357', fontSize: 11, fontWeight: 700, pointerEvents: 'none' }}>Klik untuk perbesar</span>
            </div>
            <figcaption style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 18px', color: '#526466' }} aria-live="polite">
              <span><strong style={{ display: 'block', color: '#203b43', fontSize: 14 }}>{activeSection.title}</strong><small style={{ display: 'block', marginTop: 4, fontSize: 12 }}>{activeSection.scale}</small></span>
              <span style={{ color: '#0f766e', fontSize: 12, fontWeight: 750 }}>{activeIndex + 1} / {sections.length}</span>
            </figcaption>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: '0 18px 16px' }}>
              <button type="button" onClick={showPrevious} aria-label="Lihat penampang sebelumnya" style={navButtonStyle}>‹ <span>Sebelumnya</span></button>
              <div style={{ display: 'flex', gap: 8 }} aria-label="Pilih penampang">
                {sections.map((section, index) => <button key={section.src} type="button" onClick={() => setActiveIndex(index)} aria-label={`Tampilkan ${section.title}`} aria-current={activeIndex === index ? 'true' : undefined} style={{ width: activeIndex === index ? 22 : 9, height: 9, padding: 0, border: 0, borderRadius: 99, background: activeIndex === index ? '#0f766e' : '#c4d4d0', cursor: 'pointer', transition: 'width .2s ease' }} />)}
              </div>
              <button type="button" onClick={showNext} aria-label="Lihat penampang berikutnya" style={navButtonStyle}><span>Berikutnya</span> ›</button>
            </div>
          </figure>

          <aside style={{ padding: 'clamp(18px, 3vw, 28px)', border: '1px solid #d9e7e3', borderRadius: 20, background: 'rgba(255,255,255,.82)', boxShadow: '0 10px 28px rgba(31,75,70,.05)' }}>
            <h3 style={{ margin: '0 0 5px', color: '#203b43', fontSize: 19 }}>Arti umum warna</h3>
            <p style={{ margin: '0 0 17px', color: '#718184', fontSize: 12, lineHeight: 1.6 }}>Urutan warna dibaca dari nilai rendah ke tinggi pada legenda tiap penampang.</p>
            <div style={{ display: 'grid', gap: 2 }}>
              {colorMeanings.map((item) => (
                <div key={item.name} style={{ display: 'grid', gridTemplateColumns: '13px minmax(0, 1fr)', gap: 12, padding: '11px 0', borderTop: '1px solid #e8efed' }}>
                  <span style={{ width: 12, height: 38, marginTop: 2, borderRadius: 8, background: item.color }} />
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2px 8px' }}><strong style={{ color: '#203b43', fontSize: 13 }}>{item.name}</strong><small style={{ color: '#0f766e', fontSize: 11, fontWeight: 700 }}>{item.level}</small></div>
                    <p style={{ margin: '4px 0 0', color: '#607274', fontSize: 12, lineHeight: 1.55 }}>{item.meaning}</p>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <p style={{ maxWidth: 980, margin: '18px auto 0', color: '#718184', fontSize: 12, lineHeight: 1.65, textAlign: 'center' }}>Rentang angka pada ketiga gambar berbeda, jadi warna yang sama tidak selalu menunjukkan nilai yang sama. Resistivitas dipengaruhi kadar air, porositas, kandungan lempung, mineral, dan salinitas air pori. Gunakan data sumur, kondisi geologi, dan verifikasi lapangan sebelum menyimpulkan potensi air tanah. <a href="https://www.epa.gov/environmental-geophysics/electrical-methods" target="_blank" rel="noreferrer" style={{ color: '#0f766e', fontWeight: 700, textDecoration: 'underline' }}>Baca tentang faktor yang memengaruhi resistivitas</a>.</p>
      </div>

      {isImageOpen && (
        <div role="dialog" aria-modal="true" aria-label={`Pratinjau penuh ${activeSection.title}`} onClick={() => setIsImageOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'grid', gridTemplateRows: 'auto minmax(0, 1fr) auto', placeItems: 'center', gap: 12, padding: '20px clamp(12px, 3vw, 40px)', background: 'rgba(8, 15, 20, .94)', color: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: 1500 }}>
            <div><strong style={{ display: 'block', fontSize: 15 }}>{activeSection.title}</strong><span style={{ color: '#cbd5e1', fontSize: 12 }}>{activeSection.scale}</span></div>
            <button type="button" autoFocus onClick={() => setIsImageOpen(false)} aria-label="Tutup gambar penuh" style={{ width: 42, height: 42, border: '1px solid rgba(255,255,255,.35)', borderRadius: 999, background: 'rgba(255,255,255,.12)', color: '#fff', fontSize: 27, lineHeight: 1, cursor: 'pointer' }}>×</button>
          </div>
          <div onClick={(event) => event.stopPropagation()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, width: '100%', height: '100%', minHeight: 0 }}>
            <button type="button" onClick={showPrevious} aria-label="Lihat penampang sebelumnya" style={modalNavButtonStyle}>‹</button>
            <img src={activeSection.src} alt={`${activeSection.title}, gambar penuh penampang resistivitas hasil survei geolistrik`} style={{ display: 'block', maxWidth: 'min(calc(100vw - 140px), 1250px)', maxHeight: 'calc(100vh - 130px)', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: 6, boxShadow: '0 12px 48px rgba(0,0,0,.4)' }} />
            <button type="button" onClick={showNext} aria-label="Lihat penampang berikutnya" style={modalNavButtonStyle}>›</button>
          </div>
          <p style={{ margin: 0, color: '#cbd5e1', fontSize: 12 }}>Gunakan tombol panah kiri/kanan untuk berpindah gambar · Esc untuk menutup</p>
        </div>
      )}
    </section>
  )
}

const navButtonStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  padding: '8px 10px',
  border: '1px solid #d9e7e3',
  borderRadius: 10,
  background: '#fff',
  color: '#315357',
  fontSize: 12,
  fontWeight: 700,
  cursor: 'pointer',
}

const modalNavButtonStyle: CSSProperties = {
  flexShrink: 0,
  width: 42,
  height: 42,
  border: '1px solid rgba(255,255,255,.3)',
  borderRadius: 999,
  background: 'rgba(255,255,255,.12)',
  color: '#fff',
  fontSize: 26,
  cursor: 'pointer',
}
