"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { User } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [isPetaMenuOpen, setIsPetaMenuOpen] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    setIsPetaMenuOpen(false);
  }, [pathname]);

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
    <header
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1500,
        padding: "14px 32px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        // 1. MEMBUAT NAVBAR TRANSPARAN
        background: "transparent", 
        // Menghapus efek blur dan bayangan agar benar-benar menyatu dengan background
        backdropFilter: "none",
        WebkitBackdropFilter: "none",
        boxShadow: "none", 
        transform: hidden ? "translateY(-110%)" : "translateY(0)",
        transition: "transform 0.35s ease-in-out",
        fontFamily: "sans-serif",
      }}
    >
      {/* ===== GROUP 2 LOGO ===== */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "4px", // 2. MERAPATKAN JARAK ANTAR LOGO (Dikurangi dari 16px menjadi 4px)
        }}
      >
        {/* Logo 1 (Kiri) */}
        <Link href="/" aria-label="Logo 1">
          <Image
            src="/logo/logo1.png"
            alt="Logo 1"
            width={60} // 3. MEMPERBESAR LOGO (Dari 42 menjadi 60)
            height={60}
            style={{ objectFit: "contain", display: "block" }}
          />
        </Link>

        {/* Logo 2 (Kanan) */}
        <Link href="/" aria-label="Logo 2">
          <Image
            src="/logo/logo2.png"
            alt="Logo 2"
            width={60} // 3. MEMPERBESAR LOGO (Dari 100x42 menjadi 60x60)
            height={60}
            style={{ objectFit: "contain", display: "block" }}
          />
        </Link>
      </div>

      {/* MENU PILL MERAH */}
      <nav
        style={{
          display: "flex",
          alignItems: "center",
          background: "#b91c1c",
          borderRadius: "999px",
          padding: "4px",
          gap: "4px",
        }}
      >
        {menuItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          if (item.label === "Peta") {
            return (
              <div key={item.href} style={{ position: "relative" }}>
                <button
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={isPetaMenuOpen}
                  onClick={() => setIsPetaMenuOpen((open) => !open)}
                  style={{
                    color: "#fff",
                    border: 0,
                    fontFamily: "inherit",
                    fontSize: 15,
                    fontWeight: isActive ? "bold" : 500,
                    padding: "8px 24px",
                    borderRadius: "999px",
                    background: isActive ? "#7f1d1d" : "transparent",
                    transition: "background 0.2s",
                    cursor: "pointer",
                  }}
                >
                  Peta <span aria-hidden="true" style={{ marginLeft: 5 }}>▾</span>
                </button>
                {isPetaMenuOpen && (
                  <div role="menu" aria-label="Pilihan peta" style={{ position: "absolute", top: "calc(100% + 10px)", left: "50%", transform: "translateX(-50%)", minWidth: 230, padding: 6, borderRadius: 12, background: "#fff", boxShadow: "0 8px 24px rgba(15, 23, 42, .2)" }}>
                    <Link role="menuitem" href="/peta/mitigasi-kekeringan" style={{ display: "block", padding: "10px 12px", borderRadius: 8, color: "#1e293b", textDecoration: "none", fontSize: 14, fontWeight: pathname.endsWith("/mitigasi-kekeringan") ? 700 : 500, background: pathname.endsWith("/mitigasi-kekeringan") ? "#fef2f2" : "#fff" }}>
                      Peta Mitigasi Kekeringan
                    </Link>
                    <Link role="menuitem" href="/peta/potensi-kekeringan" style={{ display: "block", padding: "10px 12px", borderRadius: 8, color: "#1e293b", textDecoration: "none", fontSize: 14, fontWeight: pathname.endsWith("/potensi-kekeringan") ? 700 : 500, background: pathname.endsWith("/potensi-kekeringan") ? "#fef2f2" : "#fff" }}>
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
              style={{
                color: "#fff",
                textDecoration: "none",
                fontSize: 15,
                fontWeight: isActive ? "bold" : 500,
                padding: "8px 24px",
                borderRadius: "999px",
                background: isActive ? "#7f1d1d" : "transparent",
                transition: "background 0.2s",
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* IKON PROFIL */}
      <Link
        href="/auth/login"
        aria-label="Login"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 42,
          height: 42,
          borderRadius: "50%",
          background: "#fff",
          border: "2.5px solid #b91c1c",
          color: "#b91c1c",
          textDecoration: "none",
        }}
      >
        <User size={22} strokeWidth={2.2} />
      </Link>
    </header>
  );
}
