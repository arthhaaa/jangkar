'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { User, LogOut } from 'lucide-react'
import type { Role } from '@/types/user'

export default function Header() {
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState<Role>('warga')
  const [isLoading, setIsLoading] = useState(true)

  const dropdownRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const router = useRouter()

  // 1. AMBIL DATA ROLE DARI API /api/auth/me
  useEffect(() => {
    async function fetchUserRole() {
      try {
        const res = await fetch('/api/auth/me')

        if (res.ok) {
          const response = await res.json()

          // Role ada di dalam response.data.role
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

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (e) {
      // ignore
    }
    router.push('/auth/login')
    router.refresh()
  }

  // Menu dinamis berdasarkan role
  const getMenuItems = () => {
    const homeHref = `/dashboard/${role}`

    const common = [
      { label: 'Home', href: homeHref },
      { label: 'Peta', href: '/peta' },
      { label: 'Laporan', href: '/laporan' },
    ]

    if (role === 'admin') {
      return [
        ...common,
        { label: 'Validasi', href: '/dashboard/admin/validasi/laporan' },
        { label: 'Rekap', href: '/dashboard/admin/rekap-survey/lapangan' },
      ]
    }

    if (role === 'petugas') {
      return [
        ...common,
        { label: 'Survei', href: '/dashboard/petugas/survei/lapangan' },
      ]
    }

    if (role === 'superadmin') {
      return [
        { label: 'Home', href: '/dashboard/superadmin' },
        { label: 'Manajemen User', href: '/dashboard/superadmin/auth/register' },
      ]
    }

    return common
  }

  const menuItems = getMenuItems()

  // Jangan render apa-apa dulu saat loading
  if (isLoading) return null

  return (
    <header
      style={{
        background: '#c02020',
        padding: '12px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '2px solid #000',
      }}
    >
      {/* KIRI: Logo J-GIS */}
      <Link
        href={`/dashboard/${role}`}
        style={{
          color: '#fff',
          fontSize: 24,
          fontWeight: 'bold',
          textDecoration: 'none',
          letterSpacing: 0.5,
        }}
      >
        J-GIS
      </Link>

      {/* KANAN: Menu + Avatar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        <nav style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {menuItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href)

            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: '#fff',
                  textDecoration: 'none',
                  fontSize: 15,
                  fontWeight: isActive ? 'bold' : 500,
                  padding: '8px 14px',
                  borderRadius: 6,
                  background: isActive ? 'rgba(0,0,0,0.2)' : 'transparent',
                  transition: 'background 0.2s',
                }}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Icon Profile + Dropdown */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setOpen(!open)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
            aria-label="Menu profil"
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: '#fff',
                border: '2px solid #000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#333',
              }}
            >
              <User size={22} strokeWidth={2.2} />
            </div>
          </button>

          {open && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: '110%',
                background: '#fff',
                border: '2px solid #000',
                borderRadius: 8,
                minWidth: 180,
                overflow: 'hidden',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                zIndex: 100,
              }}
            >
              <Link
                href={`/dashboard/${role}/profile`}
                onClick={() => setOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '12px 16px',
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
                onClick={handleLogout}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  width: '100%',
                  textAlign: 'left',
                  padding: '12px 16px',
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
            </div>
          )}
        </div>
      </div>
    </header>
  )
}