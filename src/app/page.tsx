"use client";

import Link from "next/link";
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
} from "@/lib/icons";

// Komponen panah inline
function ArrowRightInline() {
  return (
    <ArrowRight
      size={14}
      style={{ display: "inline", verticalAlign: "middle", marginLeft: 4 }}
    />
  );
}

export default function HomePage() {
  return (
    <main className="home-page">

      {/* NAVBAR */}
      <header className="navbar">
        <div className="navbar-logo">
          <div className="logo-icon">J</div>
          <div>
            <h2>J-GIS</h2>
            <span>Jember Geographic Information System</span>
          </div>
        </div>

        <nav className="navbar-menu">
          <Link href="/">Home</Link>
          <Link href="/peta">Peta</Link>
          <Link href="/laporan">Laporan</Link>
          <Link href="/auth/login">Login</Link>
        </nav>
      </header>


      {/* HERO + STATS WRAPPER */}
      <section className="hero-wrapper">

        {/* HERO CONTENT */}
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
              J-GIS merupakan platform informasi geografis
              yang membantu masyarakat dan pemerintah dalam
              mengakses informasi spasial Kabupaten Jember
              secara mudah dan terintegrasi.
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
                <strong>J-GIS</strong>
                <span>Peta Interaktif Kabupaten Jember</span>
              </div>
            </div>
          </div>
        </div>


        {/* STATS CARDS */}
        <div className="stats-section">
          <div className="stats-container">

            {/* Card 1 */}
            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-orange">
                  <MapPin size={24} />
                </div>
                <div className="stat-badge badge-orange">
                  12+ Laporan Aktif
                </div>
              </div>
              <div className="stat-card-bottom">
                <h3>Titik Laporan</h3>
                <Link href="/laporan" className="stat-link link-orange">
                  Buka Peta Titik Laporan <ArrowRightInline />
                </Link>
              </div>
            </div>

            {/* Card 2 */}
            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-blue">
                  <Droplet size={24} />
                </div>
                <div className="stat-badge badge-blue">
                  48+ Titik Dropping
                </div>
              </div>
              <div className="stat-card-bottom">
                <h3>Titik Dropping Air</h3>
                <Link href="/peta" className="stat-link link-blue">
                  Buka Peta Dropping Air <ArrowRightInline />
                </Link>
              </div>
            </div>

            {/* Card 3 */}
            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-green">
                  <BarChart3 size={24} />
                </div>
                <div className="stat-badge badge-green">
                  35+ Titik Survey
                </div>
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
      {/* FEATURES */}
      <section className="features-section">
        <div className="section-heading">
          <span>Keunggulan J-GIS</span>
          <h2>
            Mitigasi &<br />
            Pengelolaan Wilayah
          </h2>
        </div>

        <div className="feature-grid">

          <div className="feature-card">
            <div className="feature-icon icon-red">
              <Map size={32} />
            </div>
            <h3>Informasi Berbasis Lokal</h3>
            <p>
              Informasi kekeringan disajikan berdasarkan lokasi sehingga
              kondisi di setiap wilayah lebih mudah dipahami.
            </p>
            <Link href="/artikel/3" className="article-link link-red">
              Data Spasial Presisi <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-blue">
              <ClipboardList size={32} />
            </div>
            <h3>Pelaporan Lebih Terstruktur</h3>
            <p>
              Informasi laporan kekeringan dapat disampaikan dan
              dikelola melalui satu sistem.
            </p>
            <Link href="/artikel/3" className="article-link link-blue">
              Sentralisasi Sistem <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-orange">
              <ShieldCheck size={32} />
            </div>
            <h3>Informasi Mitigasi</h3>
            <p>
              Informasi kegiatan mitigasi kekeringan dapat diakses
              melalui peta.
            </p>
            <Link href="/artikel/3" className="article-link link-orange">
              Pemetaan Interaktif <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-green">
              <Users size={32} />
            </div>
            <h3>Mendukung Koordinasi</h3>
            <p>
              Data laporan, pengajuan, dan hasil survei dapat
              menjadi informasi pendukung bagi pihak terkait.
            </p>
            <Link href="/artikel/3" className="article-link link-green">
              Kolaborasi Lintas Sektor <ArrowRightInline />
            </Link>
          </div>

        </div>
      </section>


      {/* METODOLOGI */}
      <section className="method-section">
        <div className="method-header">
          <span>METODOLOGI & ALUR KERJA</span>
          <h2>Bagaimana J-GIS Menghasilkan Analisis Presisi</h2>
        </div>

        <div className="method-grid">

          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-gray">01</div>
              <div className="method-icon icon-gray">
                <Satellite size={28} />
              </div>
            </div>
            <h3>Akuisisi & Survei Lapangan</h3>
            <ul>
              <li>Pengukuran lintasan resistivitas batuan</li>
              <li>Verifikasi koordinat ground control point</li>
            </ul>
          </div>

          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-green">02</div>
              <div className="method-icon icon-green">
                <Cpu size={28} />
              </div>
            </div>
            <h3>Pemrosesan & Analisis Spasial</h3>
            <ul>
              <li>Perhitungan indeks spektral vegetasi & air</li>
              <li>Pemodelan lapisan hidrogeologi formasi</li>
            </ul>
          </div>

          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-gray">03</div>
              <div className="method-icon icon-gray">
                <Monitor size={28} />
              </div>
            </div>
            <h3>Diseminasi WebGIS Interaktif</h3>
            <ul>
              <li>Akses multi-platform via peramban desktop</li>
              <li>Rekomendasi mitigasi & pengeboran air</li>
            </ul>
          </div>

        </div>
      </section>


      {/* ARTIKEL TERKAIT */}
      <section className="article-section">
        <div className="article-header">
          <h2>Artikel Terkait</h2>
        </div>

        <div className="article-grid">

          {/* Artikel 1 — Biru */}
          <div className="article-card">
            <div className="article-image bg-blue">
              <span className="article-icon">
                <Droplets size={40} />
              </span>
            </div>
            <div className="article-content">
              <h3>Sebaran Kekeringan Meteorologis dan Implikasinya di Kabupaten Jember</h3>
              <p>
                Apasri dkk. melakukan penelitian tentang kekeringan
                meteorologis di Kabupaten Jember pada periode 2004-2023.
                Penelitian menggunakan Standardized Precipitation Index (SPI)
                dengan beberapa skala waktu dan memetakan persebaran
                kekeringan menggunakan Inverse Distance Weighted (IDW) dalam SIG.
              </p>
              <Link href="/artikel/1" className="article-link link-blue">
                Baca Artikel <ArrowRightInline />
              </Link>
            </div>
          </div>

          {/* Artikel 2 — Coklat */}
          <div className="article-card">
            <div className="article-image bg-brown">
              <span className="article-icon">
                <Sun size={40} />
              </span>
            </div>
            <div className="article-content">
              <h3>Analisis Kekeringan Menggunakan SPI dan RAI di DAS Bedadung Kabupaten Jember</h3>
              <p>
                Penelitian tahun 2026 ini menggunakan SPI dan Rainfall
                Anomaly Index (RAI) untuk mengevaluasi karakteristik
                kekeringan. Peneliti juga membandingkan hasil pemetaan
                dengan data kejadian kekeringan BPBD.
              </p>
              <Link href="/artikel/2" className="article-link link-brown">
                Baca Artikel <ArrowRightInline />
              </Link>
            </div>
          </div>

          {/* Artikel 3 — Biru Tua */}
          <div className="article-card">
            <div className="article-image bg-dark-blue">
              <span className="article-icon">
                <Layers size={40} />
              </span>
            </div>
            <div className="article-content">
              <h3>Pemetaan Muka Air Tanah Berbasis SIG sebagai Dasar Mitigasi Kekeringan</h3>
              <p>
                Penelitian ini mengambil lokasi Desa Sumberping,
                Kabupaten Jember dan menggunakan data kedalaman muka air
                tanah dari sumur masyarakat. Data tersebut dianalisis
                menggunakan GIS untuk menghasilkan peta kontur muka air
                tanah, arah aliran air tanah, dan zona yang berpotensi
                rawan terhadap kekeringan.
              </p>
              <Link href="/artikel/3" className="article-link link-dark-blue">
                Baca Artikel <ArrowRightInline />
              </Link>
            </div>
          </div>

        </div>
      </section>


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
              <div className="footer-contact-icon">
                <MapPin size={20} />
              </div>
              <div>
                <strong>ALAMAT</strong>
                <p>
                  Jl. Raden Wijaya No.39, Wirowong, Kec. Mayangan,
                  Kota Probolinggo, Jawa Timur 67216
                </p>
              </div>
            </div>

            <div className="footer-contact-item">
              <div className="footer-contact-icon">
                <Mail size={20} />
              </div>
              <div>
                <strong>EMAIL</strong>
                <p>contact@sinergispasial.com</p>
              </div>
            </div>

            <div className="footer-contact-item">
              <div className="footer-contact-icon">
                <Phone size={20} />
              </div>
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