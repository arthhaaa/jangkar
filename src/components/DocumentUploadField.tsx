'use client'

import { useEffect, useId, useState } from 'react'
import { FileText, UploadCloud, X } from 'lucide-react'

export default function DocumentUploadField({ file, onFileChange, label = 'Surat tugas' }: { file: File | null; onFileChange: (file: File | null) => void; label?: string }) {
  const inputId = `document-upload-${useId()}`
  const [previewUrl, setPreviewUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!file) {
      setPreviewUrl('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const selectFile = (selected: File | undefined) => {
    setError('')
    if (!selected) return
    const validType = selected.type === 'application/pdf' || selected.type.startsWith('image/')
    if (!validType) {
      setError('Pilih dokumen PDF atau file gambar.')
      return
    }
    onFileChange(selected)
  }

  return (
    <div>
      <div style={{ marginBottom: 6, color: '#334155', fontSize: 13, fontWeight: 650 }}>{label}</div>
      <input type="file" accept="application/pdf,image/*,.pdf" onChange={(event) => { selectFile(event.target.files?.[0]); event.currentTarget.value = '' }} style={{ display: 'none' }} id={inputId} />
      <label htmlFor={inputId} style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, border: `1px dashed ${file ? '#0d9488' : '#94a3b8'}`, borderRadius: 10, background: file ? '#f0fdfa' : '#f8fafc', color: file ? '#0f766e' : '#475569', fontSize: 12, fontWeight: 650, cursor: 'pointer' }}>
        <UploadCloud size={17} />{file?.name || 'Pilih surat tugas (PDF atau gambar)'}
      </label>
      {error && <div role="alert" style={{ marginTop: 7, color: '#b91c1c', fontSize: 12 }}>{error}</div>}
      {file && previewUrl && (
        <div style={{ marginTop: 10, padding: 8, border: '1px solid #e2e8f0', borderRadius: 9, background: '#f8fafc' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 7, color: '#475569', fontSize: 11 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}><FileText size={14} /> <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name} · {(file.size / 1024).toFixed(0)} KB</span></span>
            <button type="button" onClick={() => onFileChange(null)} aria-label="Hapus surat tugas" title="Hapus file" style={{ display: 'grid', placeItems: 'center', width: 25, height: 25, border: 0, borderRadius: 6, background: '#fee2e2', color: '#b91c1c', cursor: 'pointer', flexShrink: 0 }}><X size={14} /></button>
          </div>
          {file.type === 'application/pdf'
            ? <iframe src={previewUrl} title="Pratinjau surat tugas PDF" style={{ width: '100%', height: 250, border: '1px solid #cbd5e1', borderRadius: 6, background: 'white' }} />
            : <img src={previewUrl} alt="Pratinjau surat tugas" style={{ display: 'block', maxWidth: '100%', maxHeight: 250, margin: '0 auto', objectFit: 'contain', borderRadius: 6 }} />}
        </div>
      )}
    </div>
  )
}
