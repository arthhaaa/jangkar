import Image from 'next/image'
import { MapPin } from 'lucide-react'

export default function DashboardMapPreview() {
  return (
    <>
      <Image
        src="/images/peta-jember-merah-transparan.png"
        alt="Peta Kabupaten Jember dengan pembagian wilayah kecamatan"
        fill
        sizes="(max-width: 900px) 100vw, 50vw"
        style={{ objectFit: 'contain', padding: 8 }}
      />
      <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 2, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 13px', border: '1px solid rgba(255,255,255,.8)', borderRadius: 999, background: 'rgba(255,255,255,.94)', color: '#991b1b', boxShadow: '0 4px 14px rgba(15,23,42,.12)', backdropFilter: 'blur(6px)' }}>
        <MapPin size={16} aria-hidden="true" />
        <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.04em' }}>PETA KABUPATEN JEMBER</span>
      </div>
    </>
  )
}
