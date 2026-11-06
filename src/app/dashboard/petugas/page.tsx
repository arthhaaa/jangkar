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
  ArrowRight,
  Satellite,
  Monitor,
  Cpu,
  Layers,
  Sun,
  Droplets
} from '@/lib/icons'

function ArrowRightInline() {
  return (
    <ArrowRight
      size={14}
      style={{ display: 'inline', verticalAlign: 'middle', marginLeft: 4 }}
    />
  )
}

export default function PetugasDashboard() {
  return (
    <>
      {/* HERO + STATS WRAPPER */}
      <section className="hero-wrapper">
        <div className="hero-section">
          {/* KOLOM KIRI: TEKS */}
          <div className="hero-content">
            <span className="hero-badge">
              DASHBOARD PETUGAS LAPANGAN
            </span>
            <h1>
              Selamat Datang,<br />
              <span>Petugas</span> J-GIS
            </h1>
            <p>
              Kelola survei lapangan, survei geolistrik, dan pantau data
              kekeringan di Kabupaten Jember melalui dashboard ini.
            </p>
            <div className="hero-actions">
              <Link href="/dashboard/petugas/survei-lapangan" className="btn-primary">
                Survei Lapangan
              </Link>
              <Link href="/dashboard/petugas/survei-geolistrik" className="btn-secondary">
                Survei Geolistrik
              </Link>
            </div>
          </div>

          {/* KOLOM KANAN: GAMBAR PETA */}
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
            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-orange">
                  <MapPin size={24} />
                </div>
                <div className="stat-badge badge-orange">12+ Laporan Aktif</div>
              </div>
              <div className="stat-card-bottom">
                <h3>Titik Laporan</h3>
                <Link href="/peta?layer=laporan" className="stat-link link-orange">
                  Buka Peta Titik Laporan <ArrowRightInline />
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
                <Link href="/peta?layer=mitigasi" className="stat-link link-blue">
                  Buka Peta Dropping Air <ArrowRightInline />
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
                <Link href="/dashboard/petugas/survei-geolistrik" className="stat-link link-green">
                  Buka Data Survei <ArrowRightInline />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section">
        <div className="section-heading">
          <span>Tugas Petugas</span>
          <h2>
            Kelola Survei &<br />
            Data Lapangan
          </h2>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon icon-red">
              <Map size={32} />
            </div>
            <h3>Survei Lapangan</h3>
            <p>
              Input dan kelola data survei lapangan yang Anda lakukan di
              berbagai wilayah Kabupaten Jember.
            </p>
            <Link href="/dashboard/petugas/survei-lapangan" className="article-link link-red">
              Buka Survei Lapangan <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-blue">
              <ClipboardList size={32} />
            </div>
            <h3>Survei Geolistrik</h3>
            <p>
              Kelola data pengukuran geolistrik untuk identifikasi potensi
              air tanah di wilayah kerja Anda.
            </p>
            <Link href="/dashboard/petugas/survei-geolistrik" className="article-link link-blue">
              Buka Survei Geolistrik <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-orange">
              <ShieldCheck size={32} />
            </div>
            <h3>Peta Laporan</h3>
            <p>
              Lihat sebaran laporan kekeringan dari masyarakat di peta
              interaktif.
            </p>
            <Link href="/peta?layer=laporan" className="article-link link-orange">
              Buka Peta Laporan <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-green">
              <Users size={32} />
            </div>
            <h3>Peta Mitigasi</h3>
            <p>
              Lihat titik-titik mitigasi kekeringan yang sudah dilakukan
              di lapangan.
            </p>
            <Link href="/peta?layer=mitigasi" className="article-link link-green">
              Buka Peta Mitigasi <ArrowRightInline />
            </Link>
          </div>
        </div>
      </section>

      {/* METODOLOGI (TAMBAHAN AGAR SAMA SEPERTI WARGA) */}
      <section className="method-section">
        <div className="method-header">
          <span>METODOLOGI & ALUR KERJA</span>
          <h2>Bagaimana Petugas Menghasilkan Data Presisi</h2>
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

      {/* ARTIKEL TERKAIT (TAMBAHAN AGAR SAMA SEPERTI WARGA) */}
      <section className="article-section">
        <div className="article-header">
          <h2>Artikel Terkait</h2>
        </div>

        <div className="article-grid">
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
              </p>
              <Link href="/artikel/1" className="article-link link-blue">
                Baca Artikel <ArrowRightInline />
              </Link>
            </div>
          </div>

          <div className="article-card">
            <div className="article-image bg-brown">
              <span className="article-icon">
                <Sun size={40} />
              </span>
            </div>
            <div className="article-content">
              <h3>Analisis Kekeringan Menggunakan SPI dan RAI di DAS Bedadung</h3>
              <p>
                Penelitian tahun 2026 ini menggunakan SPI dan Rainfall
                Anomaly Index (RAI) untuk mengevaluasi karakteristik
                kekeringan.
              </p>
              <Link href="/artikel/2" className="article-link link-brown">
                Baca Artikel <ArrowRightInline />
              </Link>
            </div>
          </div>

          <div className="article-card">
            <div className="article-image bg-dark-blue">
              <span className="article-icon">
                <Layers size={40} />
              </span>
            </div>
            <div className="article-content">
              <h3>Pemetaan Muka Air Tanah Berbasis SIG sebagai Dasar Mitigasi</h3>
              <p>
                Penelitian ini mengambil lokasi Desa Sumberping,
                Kabupaten Jember dan menggunakan data kedalaman muka air
                tanah dari sumur masyarakat.
              </p>
              <Link href="/artikel/3" className="article-link link-dark-blue">
                Baca Artikel <ArrowRightInline />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}