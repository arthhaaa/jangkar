"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  MapPin,
  Droplet,
  BarChart3,
  Map,
  ClipboardList,
  ShieldCheck,
  Users,
  Satellite,
  Monitor,
  LayoutDashboard,
  Droplets,
  Sun,
  Layers,
  Mail,
  Phone,
  ArrowRight,
  Cpu,
  Send,       // Tambahan untuk Metodologi
  FileText,   // Tambahan untuk Metodologi
  Search,     // Tambahan untuk Metodologi
  PlusCircle, // Tambahan untuk Katalog Data
} from "@/lib/icons";

function ArrowRightInline() {
  return (
    <ArrowRight
      size={14}
      style={{ display: "inline", verticalAlign: "middle", marginLeft: 4 }}
    />
  );
}

export default function HomePage() {
  // Data untuk Katalog (5 Data)
  const katalogData = [
    {
      id: 1,
      title: "Sebaran Kekeringan Meteorologis dan Implikasinya di Kabupaten Jember",
      desc: "Apasri dkk. melakukan penelitian tentang kekeringan meteorologis di Kabupaten Jember pada periode 2004-2023. Penelitian menggunakan Standardized Precipitation Index (SPI) dengan beberapa skala waktu dan memetakan persebaran kekeringan menggunakan Inverse Distance Weighted (IDW) dalam SIG.",
      icon: <Droplets size={40} />,
      bgColor: "bg-blue",
      link: "/artikel/1",
      linkClass: "link-blue",
    },
    {
      id: 2,
      title: "Analisis Kekeringan Menggunakan SPI dan RAI di DAS Bedadung Kabupaten Jember",
      desc: "Penelitian tahun 2026 ini menggunakan SPI dan Rainfall Anomaly Index (RAI) untuk mengevaluasi karakteristik kekeringan. Peneliti juga membandingkan hasil pemetaan dengan data kejadian kekeringan BPBD.",
      icon: <Sun size={40} />,
      bgColor: "bg-brown",
      link: "/artikel/2",
      linkClass: "link-brown",
    },
    {
      id: 3,
      title: "Pemetaan Muka Air Tanah Berbasis SIG sebagai Dasar Mitigasi Kekeringan",
      desc: "Penelitian ini mengambil lokasi Desa Sumberping, Kabupaten Jember dan menggunakan data kedalaman muka air tanah dari sumur masyarakat. Data tersebut dianalisis menggunakan GIS untuk menghasilkan peta kontur muka air tanah, arah aliran air tanah, dan zona yang berpotensi rawan terhadap kekeringan.",
      icon: <Layers size={40} />,
      bgColor: "bg-dark-blue",
      link: "/artikel/3",
      linkClass: "link-dark-blue",
    },
    {
      id: 4,
      title: "Pemodelan Hidrogeologi untuk Deteksi Air Tanah",
      desc: "Menggunakan metode geolistrik untuk memetakan potensi air tanah di wilayah rawan kekeringan Kabupaten Jember.",
      icon: <Satellite size={40} />,
      bgColor: "bg-blue",
      link: "/artikel/4",
      linkClass: "link-blue",
    },
    {
      id: 5,
      title: "Mitigasi Bencana Kekeringan Berbasis Komunitas",
      desc: "Pendekatan partisipatif dalam menghadapi musim kemarau panjang di wilayah Kabupaten Jember.",
      icon: <Users size={40} />,
      bgColor: "bg-brown",
      link: "/artikel/5",
      linkClass: "link-brown",
    },
  ];

  return (
    <main
      style={{
        position: "relative",
        minHeight: "100vh",
        backgroundImage: "url('/images/background.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* NAVBAR */}
      <Navbar />

      {/* OVERLAY PUTIH UNTUK KONTEN */}
      <div
        style={{
          position: "relative",
          background: "rgba(255, 255, 255, 0.75)",
          minHeight: "calc(100vh - 80px)",
          paddingTop: 80,
        }}
      >
        {/* HERO + STATS WRAPPER */}
        <section className="hero-wrapper">
          <div className="hero-section">
            <div className="hero-content">
              <span className="hero-badge">
                JEMBER GEOGRAPHIC INFORMATION SYSTEM
              </span>
              <h1>
                Informasi Spasial
                <br />
                <span>Jember</span> Dalam Satu Platform
              </h1>
              <p>
                J-GIS merupakan platform informasi geografis yang membantu
                masyarakat dan pemerintah dalam mengakses informasi spasial
                Kabupaten Jember secara mudah dan terintegrasi.
              </p>
              <div className="hero-actions">
                <Link href="/auth/login" className="btn-primary">
                  Mulai Sekarang
                </Link>
                <Link href="/peta" className="btn-secondary">
                  Lihat Peta
                </Link>
              </div>
            </div>

            {/* MAP CARD */}
            <div className="hero-map">
              <div
                className="map-background"
                style={{
                  position: "relative",
                  border: "6px solid #ffffff",
                  borderRadius: "20px",
                  boxShadow: "0 8px 28px rgba(0,0,0,0.18)",
                  overflow: "hidden",
                }}
              >
                <div className="map-grid"></div>

                <div className="map-pin pin-1"><MapPin size={32} /></div>
                <div className="map-pin pin-2"><MapPin size={32} /></div>
                <div className="map-pin pin-3"><MapPin size={32} /></div>

                {/* BADGE J-GIS */}
                <div style={{ position: "absolute", top: 12, left: 12, background: "#b91c1c", color: "#fff", fontSize: 11, fontWeight: "bold", padding: "4px 10px", borderRadius: "999px", letterSpacing: 0.5, zIndex: 5 }}>
                  J-GIS
                </div>
                <div style={{ position: "absolute", top: 12, right: 12, background: "#fff", color: "#b91c1c", fontSize: 11, fontWeight: "bold", padding: "4px 10px", borderRadius: "999px", border: "1.5px solid #b91c1c", letterSpacing: 0.5, zIndex: 5 }}>
                  J-GIS
                </div>
                <div style={{ position: "absolute", bottom: 12, right: 12, background: "#b91c1c", color: "#fff", fontSize: 11, fontWeight: "bold", padding: "4px 10px", borderRadius: "999px", letterSpacing: 0.5, zIndex: 5 }}>
                  J-GIS
                </div>

                <div className="map-info">
                  <strong>J-GIS</strong>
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
                  <div className="stat-icon icon-orange"><MapPin size={24} /></div>
                  <div className="stat-badge badge-orange">12+ Laporan Aktif</div>
                </div>
                <div className="stat-card-bottom">
                  <h3>Titik Laporan</h3>
                  <Link href="/laporan" className="stat-link link-orange">
                    Buka Peta Titik Laporan <ArrowRightInline />
                  </Link>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <div className="stat-icon icon-blue"><Droplet size={24} /></div>
                  <div className="stat-badge badge-blue">48+ Titik Dropping</div>
                </div>
                <div className="stat-card-bottom">
                  <h3>Titik Dropping Air</h3>
                  <Link href="/peta" className="stat-link link-blue">
                    Buka Peta Dropping Air <ArrowRightInline />
                  </Link>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <div className="stat-icon icon-green"><BarChart3 size={24} /></div>
                  <div className="stat-badge badge-green">35+ Titik Survey</div>
                </div>
                <div className="stat-card-bottom">
                  <h3>Titik Geolistrik</h3>
                  <Link href="/peta" className="stat-link link-green">
                    Buka Peta Geolistrik <ArrowRightInline />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="features-section">
          <div className="section-heading">
            <span>Keunggulan J-GIS</span>
            <h2>Mitigasi &<br />Pengelolaan Wilayah</h2>
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon icon-red"><Map size={32} /></div>
              <h3>Informasi Berbasis Lokal</h3>
              <p>Informasi kekeringan disajikan berdasarkan lokasi sehingga kondisi di setiap wilayah lebih mudah dipahami.</p>
              <Link href="/artikel/3" className="article-link link-red">
                Data Spasial Presisi <ArrowRightInline />
              </Link>
            </div>

            <div className="feature-card">
              <div className="feature-icon icon-blue"><ClipboardList size={32} /></div>
              <h3>Pelaporan Lebih Terstruktur</h3>
              <p>Informasi laporan kekeringan dapat disampaikan dan dikelola melalui satu sistem.</p>
              <Link href="/artikel/3" className="article-link link-blue">
                Sentralisasi Sistem <ArrowRightInline />
              </Link>
            </div>

            <div className="feature-card">
              <div className="feature-icon icon-orange"><ShieldCheck size={32} /></div>
              <h3>Informasi Mitigasi</h3>
              <p>Informasi kegiatan mitigasi kekeringan dapat diakses melalui peta.</p>
              <Link href="/artikel/3" className="article-link link-orange">
                Pemetaan Interaktif <ArrowRightInline />
              </Link>
            </div>

            <div className="feature-card">
              <div className="feature-icon icon-green"><Users size={32} /></div>
              <h3>Mendukung Koordinasi</h3>
              <p>Data laporan, pengajuan, dan hasil survei dapat menjadi informasi pendukung bagi pihak terkait.</p>
              <Link href="/artikel/3" className="article-link link-green">
                Kolaborasi Lintas Sektor <ArrowRightInline />
              </Link>
            </div>
          </div>
        </section>

        {/* METODOLOGI (4 KARTU) */}
        <section className="method-section">
          <div className="method-header">
            <span>METODOLOGI & ALUR KERJA</span>
            <h2>Bagaimana J-GIS Bekerja</h2>
          </div>

          <div 
            className="method-grid" 
            style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}
          >
            {/* Langkah 1 */}
            <div className="method-card">
              <div className="method-card-top">
                <div className="method-number number-gray">01</div>
                <div className="method-icon icon-gray"><Send size={28} /></div>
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
                <div className="method-icon icon-blue"><FileText size={28} /></div>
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
                <div className="method-icon icon-orange"><Search size={28} /></div>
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
                <div className="method-icon icon-green"><ShieldCheck size={28} /></div>
              </div>
              <h3>Dukung Penanganan</h3>
              <p style={{ fontSize: '14px', color: 'var(--text-light)', lineHeight: '1.6' }}>
                Informasi laporan, survei, dan mitigasi dapat digunakan sebagai pendukung penanganan kekeringan.
              </p>
            </div>
          </div>
        </section>

        {/* KATALOG DATA (SLIDER / 5 KARTU) */}
        <section className="article-section">
          <div className="article-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2>Katalog Data</h2>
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
              scrollbarWidth: 'thin'
            }}
          >
            {katalogData.map((item) => (
              <div 
                key={item.id} 
                className="article-card" 
                style={{ 
                  minWidth: '320px',
                  maxWidth: '320px',
                  scrollSnapAlign: 'start',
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
                    Baca Artikel <ArrowRightInline />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-container">
          <div className="footer-left">
            <div className="footer-logo">
              <div className="footer-logo-icon">J</div>
              <h3>J-GIS</h3>
            </div>
            <p className="footer-desc">
              J-GIS (Jember Geographic Information System) merupakan sistem
              informasi berbasis website yang dikembangkan sebagai Dashboard
              Portal Mitigasi Bencana untuk mendukung penyediaan dan
              pengelolaan informasi kekeringan di wilayah Kabupaten Jember.
            </p>
          </div>

          <div className="footer-right">
            <div className="footer-contact-item">
              <div className="footer-contact-icon"><MapPin size={20} /></div>
              <div>
                <strong>ALAMAT</strong>
                <p>Jl. Raden Wijaya No.39, Wirowong, Kec. Mayangan, Kota Probolinggo, Jawa Timur 67216</p>
              </div>
            </div>

            <div className="footer-contact-item">
              <div className="footer-contact-icon"><Mail size={20} /></div>
              <div>
                <strong>EMAIL</strong>
                <p>contact@sinergispasial.com</p>
              </div>
            </div>

            <div className="footer-contact-item">
              <div className="footer-contact-icon"><Phone size={20} /></div>
              <div>
                <strong>CONTACT</strong>
                <p>+6282 232 550 040</p>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 J-GIS. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}