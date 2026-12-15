'use client'

import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { PopupNotificationType } from '@/lib/popup-notifications'

type Notification = { type: PopupNotificationType; message: string }

export default function PopupNotificationHost() {
  const [notification, setNotification] = useState<Notification | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const show = (event: Event) => {
      const detail = (event as CustomEvent<Notification>).detail
      if (detail?.message) {
        setNotification(detail)
        setVisible(true)
      }
    }
    window.addEventListener('app:popup-notification', show)
    return () => window.removeEventListener('app:popup-notification', show)
  }, [])

  useEffect(() => {
    if (!notification) return
    const timeout = window.setTimeout(() => setVisible(false), 5000)
    const removeTimeout = window.setTimeout(() => setNotification(null), 5350)
    return () => {
      window.clearTimeout(timeout)
      window.clearTimeout(removeTimeout)
    }
  }, [notification])

  if (!notification) return null
  const color = notification.type === 'success' ? '#15803d' : notification.type === 'error' ? '#b91c1c' : '#1d4ed8'
  const Icon = notification.type === 'success' ? CheckCircle2 : notification.type === 'error' ? CircleAlert : Info
  const close = () => {
    setVisible(false)
    window.setTimeout(() => setNotification(null), 250)
  }

  return (
    <div aria-live={notification.type === 'error' ? 'assertive' : 'polite'} aria-atomic="true" style={{ position: 'fixed', top: 20, right: 20, zIndex: 100000, width: 'min( calc(100vw - 32px), 390px)', pointerEvents: 'none' }}>
      <section role={notification.type === 'error' ? 'alert' : 'status'} style={{ display: 'flex', alignItems: 'flex-start', gap: 13, padding: '16px 15px', border: `1px solid ${color}30`, borderLeft: `4px solid ${color}`, borderRadius: 14, background: '#fff', boxShadow: '0 12px 36px rgba(15,23,42,.18)', opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(-8px)', transition: 'opacity .2s ease, transform .2s ease', pointerEvents: 'auto' }}>
        <span style={{ flex: '0 0 auto', display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 11, background: `${color}12`, color }}><Icon size={20} strokeWidth={2.4} /></span>
        <div style={{ minWidth: 0, flex: 1, paddingTop: 1 }}>
          <h2 style={{ margin: '0 0 4px', color: '#0f172a', fontSize: 14, fontWeight: 750 }}>{notification.type === 'success' ? 'Berhasil' : notification.type === 'error' ? 'Terjadi kendala' : 'Informasi'}</h2>
          <p style={{ margin: 0, color: '#475569', fontSize: 13, lineHeight: 1.55, overflowWrap: 'anywhere' }}>{notification.message}</p>
        </div>
        <button type="button" aria-label="Tutup notifikasi" onClick={close} style={{ flex: '0 0 auto', display: 'grid', placeItems: 'center', width: 30, height: 30, margin: '-5px -4px 0 0', border: 0, borderRadius: 8, background: 'transparent', color: '#64748b', cursor: 'pointer' }}><X size={17} /></button>
      </section>
    </div>
  )
}
