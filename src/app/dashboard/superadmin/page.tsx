'use client'

import Link from 'next/link'
import {
  MapPin,
  BarChart3,
  Map,
  ClipboardList,
  ShieldCheck,
  Users,
  Satellite,
  Monitor,
  ArrowRight,
  Cpu,
} from '@/lib/icons' // Pastikan path ini sesuai dengan project-mu

function ArrowRightInline() {
  return (
    <ArrowRight
      size={14}
      style={{ display: 'inline', verticalAlign: 'middle', marginLeft: 4 }}
    />
  )
}

export default function SuperadminDashboard() {
  return (
    <>
      {/* HERO + STATS WRAPPER */}
      <section className="hero-wrapper">
        <div className="hero-section">
          {/* KOLOM KIRI: TEKS */}
          <div className="hero-content">
            <span className="hero-badge">
              DASHBOARD SUPERADMIN
            </span>
            <h1>
              Kelola Sistem &
              <br />
              <span>Pengguna</span> J-GIS
            </h1>
            <p>
              Kelola seluruh sistem J-GIS: manajemen pengguna, validasi laporan, 
              pengajuan, dan rekap data survei dari dashboard ini.
            </p>
            <div className="hero-actions">
              <Link href="/dashboard/superadmin/users" className="btn-primary">
                Manajemen Pengguna
              </Link>
              <Link href="/laporan" className="btn-secondary">
                Validasi Laporan
              </Link>
            </div>
          </div>

          {/* KOLOM KANAN: GAMBAR PETA (Ini yang bikin tampilan jadi seimbang) */}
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
                  <Users size={24} />
                </div>
                <div className="stat-badge badge-orange">Kelola Akun</div>
              </div>
              <div className="stat-card-bottom">
                <h3>Manajemen Pengguna</h3>
                <Link href="/dashboard/superadmin/users" className="stat-link link-orange">
                  Kelola Admin & Petugas <ArrowRightInline />
                </Link>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-blue">
                  <MapPin size={24} />
                </div>
                <div className="stat-badge badge-blue">12+ Laporan Aktif</div>
              </div>
              <div className="stat-card-bottom">
                <h3>Titik Laporan</h3>
                <Link href="/laporan" className="stat-link link-blue">
                  Validasi Laporan <ArrowRightInline />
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
                <h3>Survei Geolistrik</h3>
                <Link href="/dashboard/superadmin/survei-geolistrik" className="stat-link link-green">
                  Rekap Survei <ArrowRightInline />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section">
        <div className="section-heading">
          <span>Tugas Superadmin</span>
          <h2>
            Kelola Sistem &<br />
            Pengguna
          </h2>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon icon-red">
              <Users size={32} />
            </div>
            <h3>Manajemen Pengguna</h3>
            <p>
              Kelola akun admin, petugas, dan warga di sistem J-GIS.
            </p>
            <Link href="/dashboard/superadmin/users" className="article-link link-red">
              Buka Manajemen <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-blue">
              <Map size={32} />
            </div>
            <h3>Peta Laporan</h3>
            <p>
              Lihat sebaran laporan kekeringan masyarakat.
            </p>
            <Link href="/peta?layer=laporan" className="article-link link-blue">
              Buka Peta <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-orange">
              <ShieldCheck size={32} />
            </div>
            <h3>Pengajuan</h3>
            <p>
              Kelola pengajuan dropping air & survei geolistrik.
            </p>
            <Link href="/dashboard/superadmin/pengajuan-dropping" className="article-link link-orange">
              Buka Pengajuan <ArrowRightInline />
            </Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon icon-green">
              <ClipboardList size={32} />
            </div>
            <h3>Rekap Survei</h3>
            <p>
              Rekap data survei lapangan & geolistrik.
            </p>
            <Link href="/dashboard/superadmin/survei-lapangan" className="article-link link-green">
              Buka Rekap <ArrowRightInline />
            </Link>
          </div>
        </div>
      </section>

      {/* METODOLOGI (Opsional, tambahkan jika ingin sama persis dengan warga) */}
      <section className="method-section">
        <div className="method-header">
          <span>ALUR KERJA SISTEM</span>
          <h2>Bagaimana Sistem J-GIS Dikelola</h2>
        </div>

        <div className="method-grid">
          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-gray">01</div>
              <div className="method-icon icon-gray">
                <Satellite size={28} />
              </div>
            </div>
            <h3>Input & Akuisisi Data</h3>
            <ul>
              <li>Penerimaan laporan masyarakat</li>
              <li>Validasi data lapangan oleh petugas</li>
            </ul>
          </div>

          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-green">02</div>
              <div className="method-icon icon-green">
                <Cpu size={28} />
              </div>
            </div>
            <h3>Pemrosesan Sistem</h3>
            <ul>
              <li>Persetujuan pengajuan dropping air</li>
              <li>Pembaruan data geolistrik terpadu</li>
            </ul>
          </div>

          <div className="method-card">
            <div className="method-card-top">
              <div className="method-number number-gray">03</div>
              <div className="method-icon icon-gray">
                <Monitor size={28} />
              </div>
            </div>
            <h3>Diseminasi Informasi</h3>
            <ul>
              <li>Publikasi peta interaktif terbaru</li>
              <li>Rekapitulasi laporan untuk pengambilan keputusan</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}