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
} from '@/lib/icons'

function ArrowRightInline() {
  return (
    <ArrowRight
      size={14}
      style={{ display: 'inline', verticalAlign: 'middle', marginLeft: 4 }}
    />
  )
}

export default function AdminDashboard() {
  return (
    <>
      <section className="hero-wrapper">
        <div className="hero-section">
          {/* KOLOM KIRI: TEKS */}
          <div className="hero-content">
            <span className="hero-badge">DASHBOARD ADMIN</span>
            <h1>
              Selamat Datang,<br />
              <span>Admin</span> J-GIS
            </h1>
            <p>
              Kelola validasi laporan, pengajuan dropping air, pengajuan
              survei geolistrik, dan rekap data survei dari dashboard ini.
            </p>
            <div className="hero-actions">
              <Link href="/laporan" className="btn-primary">
                Validasi Laporan
              </Link>
              <Link href="/dashboard/admin/rekap-survey" className="btn-secondary">
                Rekap Survei
              </Link>
            </div>
          </div>

          {/* KOLOM KANAN: GAMBAR PETA */}
          <div className="hero-map">
            <div className="map-background">
              <div className="map-grid"></div>
              <div className="map-pin pin-1"><MapPin size={32} /></div>
              <div className="map-pin pin-2"><MapPin size={32} /></div>
              <div className="map-pin pin-3"><MapPin size={32} /></div>
              <div className="map-info">
                <strong>J-GIS</strong>
                <span>Peta Interaktif Kabupaten Jember</span>
              </div>
            </div>
          </div>
        </div>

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
                  Validasi Laporan <ArrowRightInline />
                </Link>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-blue"><Droplet size={24} /></div>
                <div className="stat-badge badge-blue">48+ Titik Dropping</div>
              </div>
              <div className="stat-card-bottom">
                <h3>Pengajuan Dropping Air</h3>
                <Link href="/dashboard/admin/pengajuan-dropping" className="stat-link link-blue">
                  Kelola Pengajuan <ArrowRightInline />
                </Link>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card-top">
                <div className="stat-icon icon-green"><BarChart3 size={24} /></div>
                <div className="stat-badge badge-green">35+ Titik Survey</div>
              </div>
              <div className="stat-card-bottom">
                <h3>Survei Geolistrik</h3>
                <Link href="/dashboard/admin/survei-geolistrik" className="stat-link link-green">
                  Rekap Survei <ArrowRightInline />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="section-heading">
          <span>Tugas Admin</span>
          <h2>
            Kelola Validasi &<br />
            Pengajuan
          </h2>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon icon-red"><Map size={32} /></div>
            <h3>Validasi Laporan</h3>
            <p>Validasi laporan kekeringan yang masuk dari masyarakat.</p>
            <Link href="/laporan" className="article-link link-red">
              Buka Validasi <ArrowRightInline />
            </Link>
          </div>
          <div className="feature-card">
            <div className="feature-icon icon-blue"><ClipboardList size={32} /></div>
            <h3>Pengajuan Dropping Air</h3>
            <p>Kelola pengajuan dropping air bersih dari masyarakat.</p>
            <Link href="/dashboard/admin/pengajuan-dropping" className="article-link link-blue">
              Buka Pengajuan <ArrowRightInline />
            </Link>
          </div>
          <div className="feature-card">
            <div className="feature-icon icon-orange"><ShieldCheck size={32} /></div>
            <h3>Pengajuan Survei Geolistrik</h3>
            <p>Kelola pengajuan survei geolistrik dari masyarakat.</p>
            <Link href="/dashboard/admin/pengajuan-geolistrik" className="article-link link-orange">
              Buka Pengajuan <ArrowRightInline />
            </Link>
          </div>
          <div className="feature-card">
            <div className="feature-icon icon-green"><Users size={32} /></div>
            <h3>Rekap Survei</h3>
            <p>Rekap data survei lapangan & geolistrik dari petugas.</p>
            <Link href="/dashboard/admin/survei-lapangan" className="article-link link-green">
              Buka Rekap <ArrowRightInline />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}