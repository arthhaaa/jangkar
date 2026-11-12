// lib/utils.ts
import imageCompression from 'browser-image-compression'

// ==========================================
// 1. IMAGE COMPRESSION (Maks 100 KB)
// ==========================================
export async function compressTo100KB(file: File): Promise<File> {
  const MAX_BYTES = 100 * 1024 // 100 KB

  // Jika sudah di bawah 100KB dan formatnya sudah benar, langsung return
  if (file.size <= MAX_BYTES && /image\/(jpeg|webp)/.test(file.type)) {
    return file
  }

  const compressed = await imageCompression(file, {
    maxSizeMB: 0.1,          // Target 100 KB
    maxWidthOrHeight: 1280,  // Resize dimensi agar tidak terlalu besar
    useWebWorker: true,      // Biar UI tidak freeze
    fileType: 'image/jpeg',  // Backend menerima JPEG/WebP
    initialQuality: 0.8,
  })

  return compressed
}

// ==========================================
// 2. FORMAT TANGGAL & JAM (Update Backend)
// ==========================================
export function formatTanggal(tanggal: string) {
  // tanggal dari backend formatnya "YYYY-MM-DD"
  if (!tanggal) return '-'
  const d = new Date(`${tanggal}T00:00:00`)
  return d.toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric',
  })
}

export function formatJam(created_at?: string) {
  // Jam diambil dari created_at karena tanggal_pelaporan sudah tidak ada jam
  if (!created_at) return '-'
  return new Date(created_at).toLocaleTimeString('id-ID', {
    hour: '2-digit', minute: '2-digit',
  })
}

// ==========================================
// 3. CONSTANTS DROPING AIR (Update Backend)
// ==========================================
export const STATUS_PENGADUAN_LABEL: Record<string, string> = {
  SP01: 'Menunggu',
  SP02: 'Diproses',
  SP03: 'Selesai',
  SP04: 'Ditolak',
}

export const STATUS_PENGADUAN_COLOR: Record<string, string> = {
  SP01: 'bg-yellow-100 text-yellow-800',
  SP02: 'bg-blue-100 text-blue-800',
  SP03: 'bg-green-100 text-green-800',
  SP04: 'bg-red-100 text-red-800',
}

export const TUJUAN_DROPING_LABEL: Record<string, string> = {
  TDA01: 'Rumah Tangga',
  TDA02: 'Pertanian',
  TDA03: 'Lainnya',
}