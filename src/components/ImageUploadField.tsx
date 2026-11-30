'use client'

import { useEffect, useId, useState } from 'react'
import { Image as ImageIcon, UploadCloud, X } from 'lucide-react'

const MAX_FILES = 5
const MAX_FILE_BYTES = 100 * 1024

async function compressImage(file: File): Promise<File> {
  if (file.size <= MAX_FILE_BYTES) return file

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error(`Foto “${file.name}” tidak dapat dibaca. Gunakan JPG, PNG, atau WebP.`)
  }

  try {
    const canvas = document.createElement('canvas')
    let scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    let quality = 0.82

    for (let attempt = 0; attempt < 16; attempt += 1) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Browser tidak dapat memproses foto ini.')
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
      if (!blob) throw new Error(`Foto “${file.name}” gagal dikompres.`)
      if (blob.size <= MAX_FILE_BYTES) {
        const filename = `${file.name.replace(/\.[^.]+$/, '')}.jpg`
        return new File([blob], filename, { type: 'image/jpeg', lastModified: file.lastModified })
      }

      if (quality > 0.42) quality -= 0.12
      else {
        quality = 0.72
        scale *= 0.82
      }
    }
    throw new Error(`Foto “${file.name}” belum dapat diperkecil hingga 100 KB. Coba foto dengan resolusi lebih rendah.`)
  } finally {
    bitmap.close()
  }
}

export default function ImageUploadField({
  files,
  onFilesChange,
  label = 'Dokumentasi Foto',
  maxFiles = MAX_FILES,
}: {
  files: File[]
  onFilesChange: (files: File[]) => void
  label?: string
  maxFiles?: number
}) {
  const generatedId = useId()
  const inputId = `photo-upload-${generatedId}`
  const [error, setError] = useState('')
  const [compressing, setCompressing] = useState(false)
  const [previews, setPreviews] = useState<string[]>([])

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [files])

  const handleFiles = async (selected: FileList | null) => {
    if (!selected) return
    const incoming = Array.from(selected)
    setError('')
    if (incoming.length > maxFiles) {
      setError(`Maksimal ${maxFiles} foto untuk unggahan ini.`)
      return
    }
    if (incoming.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setError('Unggah file foto JPG, PNG, atau WebP saja.')
      return
    }

    setCompressing(true)
    try {
      const compressed = await Promise.all(incoming.map(compressImage))
      const totalSize = compressed.reduce((total, file) => total + file.size, 0)
      if (totalSize > MAX_FILE_BYTES * maxFiles) throw new Error(`Total ukuran foto harus maksimal ${maxFiles * 100} KB.`)
      onFilesChange(compressed)
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Foto gagal diproses.')
    } finally {
      setCompressing(false)
    }
  }

  const removeFile = (index: number) => onFilesChange(files.filter((_, fileIndex) => fileIndex !== index))

  return (
    <div>
      <label htmlFor={inputId} style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: '#334155' }}>{label}</label>
      <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { void handleFiles(event.target.files); event.currentTarget.value = '' }} style={{ display: 'none' }} />
      <label htmlFor={inputId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: '#f8fafc', border: '2px dashed #cbd5e1', borderRadius: 12, padding: 16, cursor: compressing ? 'wait' : 'pointer', opacity: compressing ? 0.65 : 1 }}>
        <UploadCloud size={20} color="#2563eb" />
        <span style={{ fontSize: 14, fontWeight: 600, color: '#1e293b' }}>{compressing ? 'Mengompres foto…' : files.length ? `Pilih atau ganti foto (${files.length}/${maxFiles})` : 'Pilih foto laporan'}</span>
      </label>
      <div style={{ marginTop: 6, color: '#64748b', fontSize: 11 }}>Maksimal {maxFiles} foto. Tiap foto otomatis dikompres hingga 100 KB.</div>
      {error && <div role="alert" style={{ marginTop: 8, color: '#b91c1c', fontSize: 12 }}>{error}</div>}
      {files.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))', gap: 9, marginTop: 12 }}>
          {files.map((file, index) => (
            <div key={`${file.name}-${index}`} style={{ position: 'relative', overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: 9, background: '#f8fafc' }}>
              {previews[index] ? <img src={previews[index]} alt={`Pratinjau ${file.name}`} style={{ display: 'block', width: '100%', height: 82, objectFit: 'cover' }} /> : <div style={{ display: 'grid', placeItems: 'center', height: 82 }}><ImageIcon size={22} color="#94a3b8" /></div>}
              <button type="button" onClick={() => removeFile(index)} aria-label={`Hapus ${file.name}`} title="Hapus foto" style={{ position: 'absolute', top: 5, right: 5, width: 24, height: 24, display: 'grid', placeItems: 'center', border: 0, borderRadius: '50%', background: '#fff', color: '#b91c1c', cursor: 'pointer', boxShadow: '0 1px 4px #0002' }}><X size={14} /></button>
              <div title={file.name} style={{ padding: '5px 7px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#475569', fontSize: 10 }}>{file.name} · {(file.size / 1024).toFixed(0)} KB</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
