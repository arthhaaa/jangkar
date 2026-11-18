'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { User, LogOut, MapPin, Mail, Phone } from 'lucide-react'
import type { Role } from '@/types/user'

// ==== KONFIGURASI MENU PER ROLE ====
const MENU_CONFIG: Record<Role, { label: string; href: string }[]> = {
  warga: [
    { label: 'Beranda', href: '/dashboard/warga' },
    { label: 'Peta', href: '/dashboard/warga/peta' },
    { label: 'Laporan', href: '/dashboard/warga/laporan' },
    { label: 'Pengajuan Dropping Air Bersih', href: '/dashboard/warga/pengajuan-dropping' },
    { label: 'Pengajuan Survei Geolistrik', href: '/dashboard/warga/pengajuan-geolistrik' },
  ],
  petugas: [
    { label: 'Beranda', href: '/dashboard/petugas' },
    { label: 'Peta', href: '/dashboard/petugas/lapangan' },
    { label: 'Survei Laporan', href: '/dashboard/petugas/survei/laporan' },
    { label: 'Survei Geolistrik', href: '/dashboard/petugas/survei/geolistrik' },
  ],
  admin: [
    { label: 'Beranda', href: '/dashboard/admin' },
    { label: 'Laporan', href: '/dashboard/admin/validasi/laporan' },
    { label: 'Dropping Air', href: '/dashboard/admin/pengajuan-dropping' },
    { label: 'Pengajuan Geolistrik', href: '/dashboard/admin/pengajuan-geolistrik' },
    { label: 'Survei Lapangan', href: '/dashboard/admin/rekap-survey/lapangan' },
    { label: 'Hasil Geolistrik', href: '/dashboard/admin/rekap-survey/geolistrik' },
  ],
  superadmin: [
    { label: 'Beranda', href: '/dashboard/superadmin' },
    { label: 'Pengguna', href: '/dashboard/superadmin/users' },
    { label: 'Peta', href: '/dashboard/superadmin/peta' },
    { label: 'Laporan', href: '/dashboard/superadmin/laporan' },
    { label: 'Dropping Air', href: '/dashboard/superadmin/pengajuan-dropping' },
    { label: 'Pengajuan Geolistrik', href: '/dashboard/superadmin/pengajuan-geolistrik' },
    { label: 'Survei Lapangan', href: '/dashboard/superadmin/survei/lapangan' },
    { label: 'Hasil Geolistrik', href: '/dashboard/superadmin/survei/geolistrik' },
  ],
}

// ==== KOMPONEN PROFILE BUTTON (PAKAI PORTAL) ====
function ProfileButton({
  role,
  userName,
  onLogout,
}: {
  role: Role
  userName: string
  onLogout: () => void
}) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [pos, setPos] = useState({ top: 0, right: 0 })
  const btnRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node
      if (
        btnRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return
      }
      setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  // Tutup saat scroll
  useEffect(() => {
    if (!open) return
    const handleScroll = () => setOpen(false)
    window.addEventListener('scroll', handleScroll, true)
    return () => window.removeEventListener('scroll', handleScroll, true)
  }, [open])

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect()
      setPos({
        top: rect.bottom + 12,
        right: window.innerWidth - rect.right,
      })
    }
    setOpen(!open)
  }

  const dropdown =
    open && mounted
      ? createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: pos.top,
              right: pos.right,
              background: '#fff',
              border: '2px solid #b91c1c',
              borderRadius: 10,
              minWidth: 200,
              overflow: 'hidden',
              boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
              zIndex: 99999,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header user info */}
            <div
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid #eee',
                background: '#fafafa',
              }}
            >
              <div style={{ fontSize: 12, color: '#999', marginBottom: 2 }}>
                Masuk sebagai
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#b91c1c',
                  textTransform: 'capitalize',
                }}
              >
                {userName}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: '#666',
                  textTransform: 'capitalize',
                }}
              >
                {role}
              </div>
            </div>

            <Link
              href={`/dashboard/${role}/profile`}
              onClick={() => setOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '14px 18px',
                textDecoration: 'none',
                color: '#000',
                fontSize: 14,
                borderBottom: '1px solid #eee',
              }}
            >
              <User size={16} />
              Profile
            </Link>

            <button
              onClick={onLogout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                textAlign: 'left',
                padding: '14px 18px',
                background: 'transparent',
                border: 'none',
                color: '#b91c1c',
                fontSize: 14,
                cursor: 'pointer',
                fontWeight: 'bold',
              }}
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>,
          document.body
        )
      : null

  return (
    <div style={{ position: 'relative', marginLeft: 16 }}>
      <button
        ref={btnRef}
        onClick={handleToggle}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: '#fff',
          border: '2.5px solid #b91c1c',
          borderRadius: '999px',
          padding: '6px 14px 6px 6px',
          cursor: 'pointer',
          color: '#b91c1c',
          fontWeight: 600,
          fontSize: 13,
          whiteSpace: 'nowrap',
        }}
        aria-label="Menu profil"
      >
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 30,
            height: 30,
            borderRadius: '50%',
            background: '#b91c1c',
            color: '#fff',
            flexShrink: 0,
          }}
        >
          <User size={16} />
        </span>
        {userName}
      </button>
      {dropdown}
    </div>
  )
}

// ==== LAYOUT UTAMA ====
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [role, setRole] = useState<Role>('warga')
  const [userName, setUserName] = useState('User')
  const [isLoading, setIsLoading] = useState(true)
  const [hidden, setHidden] = useState(false)

  const lastScrollY = useRef(0)
  const pathname = usePathname()
  const router = useRouter()

  // LOGIKA BARU: Deteksi apakah sedang di halaman peta (untuk semua role)
  const isPetaPage = 
    pathname.includes('/peta') || 
    pathname.includes('/validasi/laporan') || 
    pathname.includes('/pengajuan-dropping') ||
    pathname.includes('/pengajuan-geolistrik')||
    pathname.includes('/petugas/lapangan') || 
    pathname.includes('/petugas/laporan') ||    
    pathname.includes('/petugas/survei');        

  // ===== AUTO-HIDE NAVBAR =====
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        setHidden(true)
      } else {
        setHidden(false)
      }
      lastScrollY.current = currentScrollY
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // ===== AMBIL ROLE & NAMA USER =====
  useEffect(() => {
    async function fetchUserRole() {
      try {
        const res = await fetch('/api/auth/me')
        if (res.ok) {
          const response = await res.json()
          const user = response.data?.user ?? response.data ?? response.user
          const userRole = user?.role ?? response.data?.role ?? response.role ?? 'warga'
          const nama = user?.nama_panjang ?? user?.nama ?? 'User'
          setRole(userRole)
          setUserName(nama)
        } else {
          router.push('/auth/login')
        }
      } catch (error) {
        console.error('Gagal mengambil data user:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchUserRole()
  }, [router])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (e) {}
    router.push('/auth/login')
    router.refresh()
  }

  if (isLoading) return null

  const menuItems = MENU_CONFIG[role] ?? MENU_CONFIG.warga

  return (
    <main
      className="home-page"
      style={{
        position: 'relative',
        minHeight: '100vh',
        // Hilangkan background jika di halaman peta agar peta full screen
        backgroundImage: isPetaPage ? 'none' : "url('/images/background.png')", 
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* ============ NAVBAR (TRANSPARAN + AUTO-HIDE) ============ */}
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 9999, // Z-INDEX TINGGI AGAR MELAYANG DI ATAS PETA LEAFLET
          padding: '14px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          
          background: 'transparent',
          backdropFilter: 'none',
          WebkitBackdropFilter: 'none',
          boxShadow: 'none',

          transform: hidden ? 'translateY(-110%)' : 'translateY(0)',
          transition: 'transform 0.35s ease-in-out',
          fontFamily: 'sans-serif',
          
          // Mengizinkan klik menembus ke peta di area kosong navbar
          pointerEvents: 'none', 
        }}
      >
        {/* 2 GROUP LOGO */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            pointerEvents: 'auto', // Aktifkan klik
          }}
        >
          <Link href={`/dashboard/${role}`} aria-label="Logo 1">
            <Image
              src="/logo/logo1.png"
              alt="Logo 1"
              width={60}
              height={60}
              style={{ objectFit: 'contain', display: 'block' }}
            />
          </Link>

          <Link href={`/dashboard/${role}`} aria-label="Logo 2">
            <Image
              src="/logo/logo2.png"
              alt="Logo 2"
              width={60}
              height={60}
              style={{ objectFit: 'contain', display: 'block' }}
            />
          </Link>
        </div>

        {/* MENU PILL MERAH */}
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            background: '#b91c1c',
            borderRadius: '999px',
            padding: '4px',
            gap: '2px',
            maxWidth: '70%',
            overflowX: 'auto',
            pointerEvents: 'auto', // Aktifkan klik
          }}
        >
          {menuItems.map((item) => {
            const pathOnly = item.href.split('?')[0]
            const isActive =
              pathname === pathOnly || pathname.startsWith(pathOnly + '/')

            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  color: '#fff',
                  textDecoration: 'none',
                  fontSize: 13,
                  fontWeight: isActive ? 'bold' : 500,
                  padding: '8px 16px',
                  borderRadius: '999px',
                  background: isActive ? '#7f1d1d' : 'transparent',
                  transition: 'background 0.2s',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* PROFILE BUTTON */}
        <div style={{ pointerEvents: 'auto' }}>
          <ProfileButton
            role={role}
            userName={userName}
            onLogout={handleLogout}
          />
        </div>
      </header>
      {/* ============ END NAVBAR ============ */}


      {/* ============ KONTEN DASHBOARD ============ */}
      <div
        style={{
          position: 'relative',
          // Jika di peta, hilangkan background putih dan padding top
          background: isPetaPage ? 'transparent' : 'rgba(255, 255, 255, 0.75)',
          minHeight: '100vh',
          paddingTop: isPetaPage ? 0 : 80, 
        }}
      >
        {children}
      </div>


      {/* ============ FOOTER ============ */}
      {/* Sembunyikan footer jika sedang di halaman peta */}
      {!isPetaPage && (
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
      )}
    </main>
  )
}