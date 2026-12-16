"use client";

import { useEffect, useState } from "react";
import { isApiRecord } from '@/lib/report-rows';

import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import KatalogDataPreview from "@/components/KatalogDataPreview";
import GeolistrikInfo from "@/components/GeolistrikInfo";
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
  Droplets,
  Sun,
  Layers,
  Mail,
  Phone,
  ArrowRight,
  Cpu,
  Send, // Tambahan: Untuk ikon Lapor
  FileText, // Tambahan: Untuk ikon Info Terpetakan
  Search, // Tambahan: Untuk ikon Survei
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
  const [jumlahTitik, setJumlahTitik] = useState({ kekeringan: 0, droping: 0, geolistrik: 0 });
  const [memuatJumlahTitik, setMemuatJumlahTitik] = useState(true);

  useEffect(() => {
    let masihAktif = true;
    fetch('/api/peta/laporan-daerah', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('Gagal memuat titik laporan')))
      .then((payload) => {
        if (!masihAktif) return;
        const hasil = { kekeringan: 0, droping: 0, geolistrik: 0 };
        const laporanList = isApiRecord(payload) && Array.isArray(payload.laporan) ? payload.laporan.filter(isApiRecord) : [];
        laporanList.forEach((laporan) => {
          const jenis = [laporan.jenis_laporan, laporan.titik_laporan, laporan.jenis, laporan.tipe, laporan.kategori, laporan.jenis_pengajuan]
            .filter((value) => typeof value === 'string' && value.trim()).join(' ').toLowerCase();
          const kategori = jenis.includes('geo') || jenis.includes('listrik') ? 'geolistrik'
            : jenis.includes('drop') ? 'droping' : jenis.includes('kering') ? 'kekeringan' : null;
          const koordinatValue = laporan.koordinat;
          const koordinat = typeof koordinatValue === 'object' && koordinatValue !== null && !Array.isArray(koordinatValue)
            ? (koordinatValue as Record<string, unknown>).coordinates
            : koordinatValue;
          if (!kategori || !Array.isArray(koordinat) || koordinat.length < 2) return;
          hasil[kategori] += 1;
        });
        setJumlahTitik(hasil);
      })
      .catch(() => { if (masihAktif) setJumlahTitik({ kekeringan: 0, droping: 0, geolistrik: 0 }); })
      .finally(() => { if (masihAktif) setMemuatJumlahTitik(false); });
    return () => { masihAktif = false; };
  }, []);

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
                Antisipasi dan Mitigasi Kekeringan berbasis Geospasial Portal
              </span>
              <h1>
                JANGKAR
                <br />
                <span>Jember</span>
              </h1>
              <p>
                JANGKAR (Jember Antisipasi dan Mitigasi Kekeringan berbasis Geospasial Portal) merupakan sistem informasi berbasis WebGIS yang 
                dikembangkan sebagai Dashboard Portal Mitigasi Bencana Kekeringan untuk mendukung penyediaan dan pengelolaan 
                informasi kekeringan di wilayah Kabupaten Jember.
              </p>
              <div className="hero-actions">
                <Link href="/auth/login" className="btn-primary">
                  Mulai Sekarang
                </Link>
              </div>
            </div>

            {/* MAP CARD */}
            <div className="hero-map">
              <div
                className="map-background dashboard-map-preview"
                style={{
                  position: "relative",
                  border: "6px solid #ffffff",
                  borderRadius: "20px",
                  boxShadow: "0 8px 28px rgba(0,0,0,0.18)",
                  overflow: "hidden",
                  background: "linear-gradient(145deg, #fff7f7, #fce7e7)",
                }}
              >
                <Image
                  src="/images/peta-jember-merah-transparan.png"
                  alt="Peta Kabupaten Jember dengan pembagian wilayah kecamatan"
                  fill
                  priority
                  sizes="(max-width: 900px) 100vw, 50vw"
                  style={{ objectFit: "contain", padding: 8 }}
                />
                <div style={{ position: "absolute", top: 16, left: 16, zIndex: 2, display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 13px", border: "1px solid rgba(255,255,255,.8)", borderRadius: 999, background: "rgba(255,255,255,.94)", color: "#991b1b", boxShadow: "0 4px 14px rgba(15,23,42,.12)", backdropFilter: "blur(6px)" }}>
                  <MapPin size={16} aria-hidden="true" />
                  <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".04em" }}>PETA KABUPATEN JEMBER</span>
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
                <div className="stat-badge badge-orange">{memuatJumlahTitik ? 'Memuat…' : `${jumlahTitik.kekeringan} Laporan Aktif`}</div>
                </div>
                <div className="stat-card-bottom">
                  <h3>Titik Laporan</h3>
                  <Link href="/peta?layer=kekeringan" className="stat-link link-orange">
                    Buka Peta Titik Laporan <ArrowRightInline />
                  </Link>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <div className="stat-icon icon-blue"><Droplet size={24} /></div>
                <div className="stat-badge badge-blue">{memuatJumlahTitik ? 'Memuat…' : `${jumlahTitik.droping} Titik Dropping`}</div>
                </div>
                <div className="stat-card-bottom">
                  <h3>Titik Dropping Air</h3>
                  <Link href="/peta?layer=droping" className="stat-link link-blue">
                    Buka Peta Dropping Air <ArrowRightInline />
                  </Link>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top">
                  <div className="stat-icon icon-green"><BarChart3 size={24} /></div>
                <div className="stat-badge badge-green">{memuatJumlahTitik ? 'Memuat…' : `${jumlahTitik.geolistrik} Titik Survei`}</div>
                </div>
                <div className="stat-card-bottom">
                  <h3>Titik Geolistrik</h3>
                  <Link href="/peta?layer=geolistrik" className="stat-link link-green">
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
            <span>KEUNGGULAN PLATFORM</span>
            <h2>Keunggulan Utama JANGKAR dalam Mitigasi<br />Bencana Kekeringan</h2>
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon icon-red"><Map size={32} /></div>
              <h3>Informasi Berbasis Lokasi</h3>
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

        <GeolistrikInfo />
        {/* METODOLOGI (SUDAH MENJADI 4 KARTU) */}
        <section className="method-section">
          <div className="method-header">
            <span>METODOLOGI & ALUR KERJA</span>
            <h2>Bagaimana JANGKAR Bekerja</h2>
          </div>

          {/* Grid diubah menjadi 4 kolom menggunakan inline style agar otomatis rapi */}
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
      <KatalogDataPreview />
      </div>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-container">
          <div className="footer-left">
            <div className="footer-logo">
              <Image src="/logo/logo1.png" alt="Logo JANGKAR" width={36} height={42} className="footer-logo-icon" />
              <h3>JANGKAR</h3>
            </div>
            <p className="footer-desc">
              JANGKAR (Jember Antisipasi dan Mitigasi Kekeringan berbasis Geospasial Portal) merupakan sistem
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

          <div className="footer-developers">
            <h4>TIM PENGEMBANG</h4>
            <ul className="footer-developer-list">
              <li>Atsilah Fakihatul Jannah</li>
              <li>Intan Muliawati Rayhana</li>
              <li>Nayla Lisabrina Salsabella</li>
              <li>Quartha Yudha</li>
              <li>Muhammad Habib Ar-Rasyid Ashar</li>
              <li>Muhammad Radhitya Arifiansyah</li>
              <li>Randy Putranto</li>
            </ul>
            <Link href="/tim-pengembang" className="footer-team-button">
              Lihat peran dan kontak anggota <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 JANGKAR. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
