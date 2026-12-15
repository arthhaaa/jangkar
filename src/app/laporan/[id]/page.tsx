'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, MapPin, User, Clock, CheckCircle, XCircle, FileText, Phone, Mail } from 'lucide-react'
import ModalPopup from '@/components/ModalPopup'
import { isApiRecord } from '@/lib/report-rows'

type ReportDetail = Record<string, unknown> & {
  id?: string | number
  nomor_tiket?: string | number
  no_tiket?: string | number
  status_efektif?: string
  status_pengaduan?: string
  titik_laporan?: string
  nama_pelapor?: string
  namaPelapor?: string
  created_at?: string
  alamat?: string
  alamat_lokasi?: string
  keterangan?: string
  deskripsi?: string
}

export default function PublicDetailLaporanPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [laporan, setLaporan] = useState<ReportDetail | null>(null)
  const [loading, setLoading] = useState(true)
  
  const [popupOpen, setPopupOpen] = useState(false)
  const [popupMsg, setPopupMsg] = useState('')

  useEffect(() => {
    async function fetchDetail() {
      try {
        // Panggil API publik (pastikan endpoint ini tidak butuh token di backend)
        // Jika API butuh token, kamu harus membuat API Route proxy di Next.js yang menyembunyikan token server.
        const res = await fetch(`/api/peta/laporan/${id}`) 
        
        if (res.ok) {
          const data = await res.json()
          const detail = data.data ?? data
          if (isApiRecord(detail)) setLaporan(detail)
        } else {
          setPopupMsg('Gagal mengambil detail laporan.')
          setPopupOpen(true)
        }
      } catch (err) {
        setPopupMsg('Terjadi kesalahan jaringan.')
        setPopupOpen(true)
      } finally {
        setLoading(false)
      }
    }
    if (id) fetchDetail()
  }, [id])

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Memuat detail laporan...</div>
  if (!laporan) return <div style={{ padding: 40, textAlign: 'center' }}>Laporan tidak ditemukan.</div>

  const renderStatus = (status: string) => {
    const s = (status || '').toLowerCase()
    if (['diterima', 'disetujui', 'selesai', 'sp03'].includes(s)) {
      return <span style={{ color: '#166534', background: '#dcfce7', padding: '4px 8px', borderRadius: 4, fontWeight: 'bold' }}><CheckCircle size={14} style={{ display: 'inline', marginRight: 4 }}/> Disetujui</span>
    }
    if (['ditolak', 'sp04'].includes(s)) {
      return <span style={{ color: '#991b1b', background: '#fee2e2', padding: '4px 8px', borderRadius: 4, fontWeight: 'bold' }}><XCircle size={14} style={{ display: 'inline', marginRight: 4 }}/> Ditolak</span>
    }
    return <span style={{ color: '#92400e', background: '#fef3c7', padding: '4px 8px', borderRadius: 4, fontWeight: 'bold' }}><Clock size={14} style={{ display: 'inline', marginRight: 4 }}/> Menunggu</span>
  }

  return (
    <div style={{ padding: 24, maxWidth: 800, margin: '0 auto', fontFamily: 'sans-serif' }}>
      {/* Kembali ke Beranda atau Peta Publik */}
      <Link href="/peta" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#666', textDecoration: 'none', marginBottom: 20 }}>
        <ArrowLeft size={16} /> Kembali ke Peta
      </Link>

      <div style={{ background: '#fff', padding: 32, borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #e5e7eb' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, borderBottom: '1px solid #eee', paddingBottom: 16 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 8 }}>Detail Laporan</h1>
            <p style={{ color: '#666', fontSize: 14 }}>Nomor tiket: <strong>{laporan.nomor_tiket ?? laporan.no_tiket ?? laporan.id ?? '-'}</strong></p>
          </div>
          <div>{renderStatus(laporan.status_efektif || laporan.status_pengaduan || '')}</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Kolom Kiri */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 12, color: '#888', fontWeight: 'bold', textTransform: 'uppercase' }}>Jenis Laporan</label>
              <p style={{ fontSize: 16, fontWeight: 500, marginTop: 4, textTransform: 'capitalize' }}>{laporan.titik_laporan || 'Kekeringan'}</p>
            </div>
            
            <div>
              <label style={{ fontSize: 12, color: '#888', fontWeight: 'bold', textTransform: 'uppercase' }}>Nama Pelapor</label>
              <p style={{ fontSize: 16, fontWeight: 500, marginTop: 4 }}>{laporan.nama_pelapor || laporan.namaPelapor || '-'}</p>
            </div>

            <div>
              <label style={{ fontSize: 12, color: '#888', fontWeight: 'bold', textTransform: 'uppercase' }}>Tanggal Laporan</label>
              <p style={{ fontSize: 16, fontWeight: 500, marginTop: 4 }}>
                {laporan.created_at ? new Date(laporan.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB' : '-'}
              </p>
            </div>
          </div>

          {/* Kolom Kanan */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ fontSize: 12, color: '#888', fontWeight: 'bold', textTransform: 'uppercase' }}>Alamat</label>
              <p style={{ fontSize: 16, fontWeight: 500, marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={16} color="#ef4444" /> {laporan.alamat || laporan.alamat_lokasi || 'Lokasi tidak spesifik'}
              </p>
            </div>

            <div>
              <label style={{ fontSize: 12, color: '#888', fontWeight: 'bold', textTransform: 'uppercase' }}>Keterangan / Deskripsi</label>
              <p style={{ fontSize: 14, marginTop: 4, lineHeight: 1.5, background: '#f9fafb', padding: 12, borderRadius: 8 }}>
                {laporan.keterangan || laporan.deskripsi || 'Tidak ada deskripsi.'}
              </p>
            </div>
          </div>
        </div>

        {/* Bagian Data Sensitif (Disembunyikan) */}
        <div style={{ marginTop: 32, padding: 16, background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 8 }}>
          <p style={{ fontSize: 13, color: '#92400e', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={16} />
            <em>Informasi kontak pelapor (Email/No. HP) dirahasiakan untuk menjaga privasi.</em>
          </p>
        </div>
      </div>

      <ModalPopup isOpen={popupOpen} onClose={() => setPopupOpen(false)} title={popupMsg} type="error" />
    </div>
  )
}
