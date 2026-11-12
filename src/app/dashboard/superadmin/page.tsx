'use client'

import Link from 'next/link'
import {
  MapPin,
  Droplet,
  BarChart3,
  Map,
  ClipboardList,
  ShieldCheck,
  Users,
  Satellite,
  Droplets,
  Sun,
  Layers,
  ArrowRight,
  PlusCircle,
  Send,      // Tambahan: Ikon untuk "Laporkan"
  FileText,  // Tambahan: Ikon untuk "Informasi Terpetakan"
  Search,    // Tambahan: Ikon untuk "Survei dan Pengajuan"
} from '@/lib/icons'

function ArrowRightInline() {
  return (
    <ArrowRight
      size={14}
      style={{ display: 'inline', verticalAlign: 'middle', marginLeft: 4 }}
    />
  )
}

export default function SuperSuperSuperAdminDashboard() {
  // Data Dummy untuk Katalog Artikel (Slider)
  const katalogData = [
    {
      id: 1,
      title: "Sebaran Kekeringan Meteorologis dan Implikasinya di Kabupaten Jember",
      desc: "Apasri dkk. melakukan penelitian tentang kekeringan meteorologis di Kabupaten Jember pada periode 2004-2023.",
      icon: <Droplets size={40} />,
      bgColor: "bg-blue",
      link: "/artikel/1",
      linkClass: "link-blue",
    },
    {
      id: 2,
      title: "Analisis Kekeringan Menggunakan SPI dan RAI di DAS Bedadung",
      desc: "Penelitian tahun 2026 ini menggunakan SPI dan Rainfall Anomaly Index (RAI) untuk mengevaluasi karakteristik kekeringan.",
      icon: <Sun size={40} />,
      bgColor: "bg-brown",
      link: "/artikel/2",
      linkClass: "link-brown",
    },
    {
      id: 3,
      title: "Pemetaan Muka Air Tanah Berbasis SIG sebagai Dasar Mitigasi",
      desc: "Penelitian ini mengambil lokasi Desa Sumberping, Kabupaten Jember dan menggunakan data kedalaman muka air tanah dari sumur masyarakat.",
      icon: <Layers size={40} />,
      bgColor: "bg-dark-blue",
      link: "/artikel/3",
      linkClass: "link-dark-blue",
    },
    {
      id: 4,
      title: "Panduan Mitigasi Kekeringan untuk Masyarakat",
      desc: "Langkah-langkah praktis yang bisa dilakukan warga saat musim kemarau panjang melanda wilayah Jember.",
      icon: <ShieldCheck size={40} />,
      bgColor: "bg-blue",
      link: "/artikel/4",
      linkClass: "link-blue",
    },
    {
      id: 5,
      title: "Cara Melaporkan Titik Kekeringan Melalui JANGKAR",
      desc: "Tutorial lengkap bagi warga untuk mengirimkan laporan kondisi sumur kering atau kekurangan air bersih melalui aplikasi.",
      icon: <PlusCircle size={40} />,
      bgColor: "bg-brown",
      link: "/artikel/5",
      linkClass: "link-brown",
    },
  ];

  return (
    <>
      {/* HERO + STATS WRAPPER */}
      <section className="hero-wrapper">
        <div className="hero-section">
          <div className="hero-content">
            <span className="hero-badge">
              SELAMAT DATANG DI PORTAL SuperSuperSuperAdmin JANGKAR
            </span>
            <h1>
              Pantau Kondisi
              <br />
              <span>Kekeringan</span> di Sekitarmu
            </h1>
            <p>
              Laporkan kondisi kekeringan, pantau titik dropping air, 
              dan akses informasi spasial Kabupaten Jember secara mudah 
              dan terintegrasi langsung dari perangkatmu.
            </p>
            <div className="hero-actions">
              <Link href="/dashboard/SuperSuperSuperAdmin/laporan/buat" className="btn-primary">
                Buat Laporan Baru
              </Link>
              <Link href="/peta" className="btn-secondary">
                Lihat Peta Interaktif
              </Link>
            </div>
          </div>

          <div className="hero-map">
            <div className="map-background">
              <div className="map-grid"></div>
              <div className="map-pin pin-1">
                <MapPin size={32} />
              </div>
              <div className="map-pin pin-2">
                <MapPin size={32} />
              </div>
              <div className="map-pin pin-3">
                <MapPin size={32} />
              </div>
              <div className="map-info">
                <strong>JANGKAR SuperSuperSuperAdmin</strong>
                <span>Peta Interaktif Kabupaten Jember</span>
              </div>
            </div>
          </div>
        </div>

        {/* STATS CARDS */}
        <div className="stats-section">
          <div className="stats-container">
            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-orange">
                  <MapPin size={24} />
                </div>
                <div className="stat-badge badge-orange">12+ Laporan Baru</div>
              </div>
              <div className="stat-card-bottom">
                <h3>Laporan Kekeringan</h3>
                <Link href="/dashboard/SuperSuperSuperAdmin/laporan" className="stat-link link-orange">
                  Lihat Riwayat Laporan <ArrowRightInline />
                </Link>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-blue">
                  <Droplet size={24} />
                </div>
                <div className="stat-badge badge-blue">48+ Titik Dropping</div>
              </div>
              <div className="stat-card-bottom">
                <h3>Titik Dropping Air</h3>
                <Link href="/peta" className="stat-link link-blue">
                  Cari Titik Air Terdekat <ArrowRightInline />
                </Link>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-green">
                  <BarChart3 size={24} />
                </div>
                <div className="stat-badge badge-green">35+ Titik Survey</div>
              </div>
              <div className="stat-card-bottom">
                <h3>Titik Geolistrik</h3>
                <Link href="/peta" className="stat-link link-green">
                  Lihat Peta Geolistrik <ArrowRightInline />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section">
        <div className="section-heading">
          <span>Layanan SuperSuperSuperAdmin</span>
          <h2>
            Mudah, Cepat, &<br />
            Terintegrasi
          </h2>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon icon-red">
              <Map size={32} />
            </div>
            <h3>Informasi Berbasis Lokasi</h3>
            <p>
              Informasi kekeringan disajikan berdasarkan lokasi sehingga kondisi di wilayah tempat tinggalmu lebih mudah dipahami.
            </p>
            <Link href="/artikel/3" className="article-link link-red">
              Lihat Data Spasial <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-blue">
              <ClipboardList size={32} />
            </div>
            <h3>Lapor Cepat & Mudah</h3>
            <p>
              Kamu bisa melaporkan kondisi sumur kering atau kekurangan air bersih langsung dari HP tanpa perlu datang ke kantor desa.
            </p>
            <Link href="/dashboard/SuperSuperSuperAdmin/laporan/buat" className="article-link link-blue">
              Buat Laporan Sekarang <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-orange">
              <ShieldCheck size={32} />
            </div>
            <h3>Informasi Mitigasi</h3>
            <p>
              Dapatkan panduan dan informasi kegiatan mitigasi kekeringan yang dilakukan oleh pemerintah daerah.
            </p>
            <Link href="/artikel/3" className="article-link link-orange">
              Baca Panduan Mitigasi <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-green">
              <Users size={32} />
            </div>
            <h3>Pantau Status Laporan</h3>
            <p>
              Pantau status laporan yang sudah kamu kirim, apakah sedang diproses, disurvei, atau sudah ada tindak lanjut.
            </p>
            <Link href="/dashboard/warga/laporan" className="article-link link-green">
              Cek Status Laporan <ArrowRightInline />
            </Link>
          </div>
        </div>
      </section>

      {/* METODOLOGI (4 KARTU) */}
      <section className="method-section">
        <div className="method-header">
          <span>METODOLOGI & ALUR KERJA</span>
          <h2>Bagaimana JANGKAR Bekerja</h2>
        </div>

        {/* Grid diubah menjadi 4 kolom */}
        <div 
          className="method-grid" 
          style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}
        >
          {/* Langkah 1 */}
          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-gray">01</div>
              <div className="method-icon icon-gray">
                <Send size={28} />
              </div>
            </div>
            <h3>Laporkan</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-light)', lineHeight: '1.6' }}>
              Masyarakat menyampaikan laporan kondisi kekeringan.
            </p>
          </div>

          {/* Langkah 2 */}
          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-blue">02</div>
              <div className="method-icon icon-blue">
                <FileText size={28} />
              </div>
            </div>
            <h3>Informasi Terpetakan</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-light)', lineHeight: '1.6' }}>
              Laporan disajikan berdasarkan lokasi pada peta.
            </p>
          </div>

          {/* Langkah 3 */}
          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-orange">03</div>
              <div className="method-icon icon-orange">
                <Search size={28} />
              </div>
            </div>
            <h3>Survei dan Pengajuan</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-light)', lineHeight: '1.6' }}>
              Pengguna dapat mengajukan kebutuhan droping air atau survei geolistrik.
            </p>
          </div>

          {/* Langkah 4 */}
          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-green">04</div>
              <div className="method-icon icon-green">
                <ShieldCheck size={28} />
              </div>
            </div>
            <h3>Dukung Penanganan</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-light)', lineHeight: '1.6' }}>
              Informasi laporan, survei, dan mitigasi dapat digunakan sebagai pendukung penanganan kekeringan.
            </p>
          </div>
        </div>
      </section>

      {/* KATALOG DATA (SLIDER / BISA DIGESER) */}
      <section className="article-section">
        <div className="article-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2>Artikel & Panduan Terkait</h2>
          <span style={{ fontSize: '14px', color: '#666' }}>Geser untuk melihat selengkapnya →</span>
        </div>

        {/* CONTAINER SLIDER */}
        <div 
          style={{ 
            display: 'flex', 
            gap: '24px', 
            overflowX: 'auto', 
            paddingBottom: '24px', 
            scrollSnapType: 'x mandatory',
            scrollbarWidth: 'thin' // Untuk Firefox
          }}
        >
          {katalogData.map((item) => (
            <div 
              key={item.id} 
              className="article-card" 
              style={{ 
                minWidth: '320px', // Lebar card dikunci agar bisa digeser
                maxWidth: '320px',
                scrollSnapAlign: 'start', // Agar berhenti rapi saat digeser
                flexShrink: 0 
              }}
            >
              <div className={`article-image ${item.bgColor}`}>
                <span className="article-icon">{item.icon}</span>
              </div>
              <div className="article-content">
                <h3>{item.title}</h3>
                <p style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {item.desc}
                </p>
                <Link href={item.link} className={`article-link ${item.linkClass}`}>
                  Baca Selengkapnya <ArrowRightInline />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}