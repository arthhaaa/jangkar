"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, User, X } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [isPetaMenuOpen, setIsPetaMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const lastScrollY = useRef(0);

  const closeMenus = () => {
    setIsPetaMenuOpen(false);
    setIsMobileMenuOpen(false);
  };

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        setHidden(true);
      } else {
        setHidden(false);
      }
      lastScrollY.current = currentScrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const menuItems = [
    { label: "Beranda", href: "/" },
    { label: "Peta", href: "/peta" },
    { label: "Laporan", href: "/laporan" },
  ];

  return (
    <header className="site-navbar" style={{ transform: hidden ? "translateY(-110%)" : "translateY(0)" }}>
      {/* ===== GROUP 2 LOGO ===== */}
      <div className="site-navbar-logos">
        {/* Logo 1 (Kiri) */}
        <Link href="/" aria-label="Logo 1" onClick={closeMenus}>
          <Image
            src="/logo/logo1.png"
            alt="Logo 1"
            width={60} // 3. MEMPERBESAR LOGO (Dari 42 menjadi 60)
            height={60}
            className="site-navbar-logo"
          />
        </Link>

        {/* Logo 2 (Kanan) */}
        <Link href="/" aria-label="Logo 2" onClick={closeMenus}>
          <Image
            src="/logo/logo2.png"
            alt="Logo 2"
            width={60} // 3. MEMPERBESAR LOGO (Dari 100x42 menjadi 60x60)
            height={60}
            className="site-navbar-logo"
          />
        </Link>
      </div>

      {/* MENU PILL MERAH */}
      <nav
        id="site-navbar-menu"
        aria-label="Navigasi utama"
        className={`site-navbar-menu${isMobileMenuOpen ? " is-open" : ""}`}
      >
        {menuItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          if (item.label === "Peta") {
            return (
              <div key={item.href} className="site-navbar-peta">
                <button
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={isPetaMenuOpen}
                  onClick={() => setIsPetaMenuOpen((open) => !open)}
                  className={`site-navbar-link site-navbar-peta-button${isActive ? " is-active" : ""}`}
                >
                  Peta <span aria-hidden="true" style={{ marginLeft: 5 }}>▾</span>
                </button>
                {isPetaMenuOpen && (
                  <div role="menu" aria-label="Pilihan peta" className="site-navbar-peta-options">
                    <Link role="menuitem" href="/peta/mitigasi-kekeringan" onClick={closeMenus} className={`site-navbar-peta-option${pathname.endsWith("/mitigasi-kekeringan") ? " is-active" : ""}`}>
                      Peta Mitigasi Kekeringan
                    </Link>
                    <Link role="menuitem" href="/peta/potensi-kekeringan" onClick={closeMenus} className={`site-navbar-peta-option${pathname.endsWith("/potensi-kekeringan") ? " is-active" : ""}`}>
                      Peta Potensi Kekeringan
                    </Link>
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeMenus}
              className={`site-navbar-link${isActive ? " is-active" : ""}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        className="site-navbar-toggle"
        aria-label={isMobileMenuOpen ? "Tutup menu" : "Buka menu"}
        aria-expanded={isMobileMenuOpen}
        aria-controls="site-navbar-menu"
        onClick={() => setIsMobileMenuOpen((open) => !open)}
      >
        {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* IKON PROFIL */}
      <Link
        href="/auth/login"
        aria-label="Login"
        onClick={closeMenus}
        className="site-navbar-profile"
      >
        <User size={22} strokeWidth={2.2} />
      </Link>
    </header>
  );
}
