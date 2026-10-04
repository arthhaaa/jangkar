'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { User, LogOut, MapPin, Mail, Phone } from 'lucide-react'
import type { Role } from '@/types/user'

// ==== KONFIGURASI MENU PER ROLE ====
const MENU_CONFIG: Record<Role, { label: string; href: string }[]> = {
  warga: [
    { label: 'Beranda', href: '/dashboard/warga' },
    { label: 'Peta', href: '/peta' },
    { label: 'Laporan', href: '/laporan' },
  ],
  petugas: [
    { label: 'Peta Laporan', href: '/peta?layer=laporan' },
    { label: 'Peta Mitigasi', href: '/peta?layer=mitigasi' },
    { label: 'Survei Lapangan', href: '/dashboard/petugas/survei-lapangan' },
    { label: 'Survei Geolistrik', href: '/dashboard/petugas/survei-geolistrik' },
  ],
  admin: [
    { label: 'Peta Laporan', href: '/peta?layer=laporan' },
    { label: 'Peta Mitigasi', href: '/peta?layer=mitigasi' },
    { label: 'Laporan', href: '/laporan' },
    { label: 'Dropping Air', href: '/dashboard/admin/pengajuan-dropping' },
    { label: 'Pengajuan Geolistrik', href: '/dashboard/admin/pengajuan-geolistrik' },
    { label: 'Survei Lapangan', href: '/dashboard/admin/survei-lapangan' },
    { label: 'Hasil Geolistrik', href: '/dashboard/admin/survei-geolistrik' },
  ],
  superadmin: [
    { label: 'Profil', href: '/dashboard/superadmin/profile' },
    { label: 'Pengguna', href: '/dashboard/superadmin/users' },
    { label: 'Peta Laporan', href: '/peta?layer=laporan' },
    { label: 'Peta Mitigasi', href: '/peta?layer=mitigasi' },
    { label: 'Laporan', href: '/laporan' },
    { label: 'Dropping Air', href: '/dashboard/superadmin/pengajuan-dropping' },
    { label: 'Pengajuan Geolistrik', href: '/dashboard/superadmin/pengajuan-geolistrik' },
    { label: 'Survei Lapangan', href: '/dashboard/superadmin/survei-lapangan' },
    { label: 'Hasil Geolistrik', href: '/dashboard/superadmin/survei-geolistrik' },
  ],
}

// ==== KOMPONEN PROFILE BUTTON (PAKAI PORTAL) ====
function ProfileButton({ role, onLogout }: { role: Role; onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [pos, setPos] = useState({ top: 0, right: 0 })
  const btnRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null) // <-- ref untuk dropdown

  useEffect(() => {
    setMounted(true)
  }, [])

  // Tutup dropdown saat klik di luar (perbaiki logika)
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node

      // Jangan tutup jika yang diklik adalah tombol ATAU dropdown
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
  }, [open]) // refresh listener saat open berubah

  // Tutup saat scroll (opsional, biar lebih rapi)
  useEffect(() => {
    if (!open) return
    const handleScroll = () => setOpen(false)
    window.addEventListener('scroll', handleScroll, true)
    return () => window.removeEventListener('scroll', handleScroll, true)
  }, [open])

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation() // <-- PENTING: cegah event naik ke document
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
            ref={dropdownRef}  // <-- PASANG REF DI SINI
            style={{
              position: 'fixed',
              top: pos.top,
              right: pos.right,
              background: '#fff',
              border: '2px solid #000',
              borderRadius: 8,
              minWidth: 200,
              overflow: 'hidden',
              boxShadow: '0 12px 32px rgba(0,0,0,0.25)',
              zIndex: 99999,
            }}
            onClick={(e) => e.stopPropagation()} // <-- cegah event naik
          >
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
                color: '#c02020',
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
    <div style={{ position: 'relative', marginLeft: 20 }}>
      <button
        ref={btnRef}
        onClick={handleToggle}
        style={{
          width: 42,
          height: 42,
          borderRadius: '50%',
          background: '#fff',
          border: '2px solid #fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#c02020',
          cursor: 'pointer',
          padding: 0,
        }}
        aria-label="Menu profil"
      >
        <User size={22} strokeWidth={2.2} />
      </button>
      {dropdown}
    </div>
  )
}

// ==== LAYOUT UTAMA ====
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('warga')
  const [isLoading, setIsLoading] = useState(true)
  const pathname = usePathname()
  const router = useRouter()

  // Ambil role user dari API
  useEffect(() => {
    async function fetchUserRole() {
      try {
        const res = await fetch('/api/auth/me')
        if (res.ok) {
          const response = await res.json()
          const userRole = response.data?.role ?? response.role ?? 'warga'
          setRole(userRole)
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
    <main className="home-page">
      {/* ==== HEADBAR (SAMA SEPERTI LANDING PAGE) ==== */}
      <header className="navbar">
        {/* Logo */}
        <Link
          href={`/dashboard/${role}`}
          className="navbar-logo"
          style={{ textDecoration: 'none' }}
        >
          <div className="logo-icon">J</div>
          <div>
            <h2>J-GIS</h2>
            <span>Jember Geographic Information System</span>
          </div>
        </Link>

        {/* Menu + Profile */}
        <nav className="navbar-menu">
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
                  fontWeight: isActive ? 'bold' : 500,
                  borderBottom: isActive
                    ? '2px solid #fff'
                    : '2px solid transparent',
                  paddingBottom: 4,
                  transition: 'border-color 0.2s, color 0.2s',
                }}
              >
                {item.label}
              </Link>
            )
          })}

          {/* Icon Profile dengan Portal Dropdown */}
          <ProfileButton role={role} onLogout={handleLogout} />
        </nav>
      </header>

      {/* ==== KONTEN DASHBOARD ==== */}
      {children}

      {/* ==== FOOTER ==== */}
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
  )
}