'use client'

import React from 'react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  type?: 'confirm' | 'success' | 'error'
  onConfirm?: () => void
  confirmText?: string
  cancelText?: string
}

export default function ModalPopup({
  isOpen,
  onClose,
  title,
  type = 'success',
  onConfirm,
  confirmText = 'Iya',
  cancelText = 'Tidak',
}: ModalProps) {
  if (!isOpen) return null

  // Desain khusus untuk Konfirmasi (seperti gambar pertama)
  if (type === 'confirm') {
    return (
      <div style={styles.overlay}>
        <div style={styles.modalBox}>
          <h2 style={styles.titleConfirm}>{title}</h2>
          <div style={styles.buttonGroup}>
            <button style={styles.btnBatal} onClick={onClose}>
              {cancelText}
            </button>
            <button style={styles.btnIya} onClick={onConfirm}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Desain untuk Notifikasi Berhasil/Gagal (seperti gambar kedua, sedikit dipercantik)
  return (
    <div style={styles.overlay}>
      <div style={{...styles.modalBox, padding: '40px 30px'}}>
        <h2 style={{
          ...styles.titleNotif, 
          color: type === 'success' ? '#1a7a5e' : '#b91c1c' // Warna teks beda untuk error
        }}>
          {title}
        </h2>
        <button style={styles.btnTutup} onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>
  )
}

// --- CSS IN JS (Agar tidak perlu file CSS terpisah) ---
const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  modalBox: {
    backgroundColor: '#fff',
    border: '2px solid #000', // Border tebal seperti di gambar
    borderRadius: '16px',     // Sudut melengkung
    padding: '30px',
    minWidth: '350px',
    textAlign: 'center',
    boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
  },
  titleConfirm: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#000',
    marginBottom: '30px',
    lineHeight: '1.4',
  },
  titleNotif: {
    fontSize: '22px',
    fontWeight: 'bold',
    margin: 0,
  },
  buttonGroup: {
    display: 'flex',
    justifyContent: 'center',
    gap: '15px',
  },
  btnBatal: {
    backgroundColor: '#b91c1c', // Merah
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 30px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  btnIya: {
    backgroundColor: '#1a7a5e', // Hijau gelap
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 30px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  btnTutup: {
    marginTop: '25px',
    backgroundColor: '#1a7a5e',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 24px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  }
}