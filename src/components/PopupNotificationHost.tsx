'use client'

import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { PopupNotificationType } from '@/lib/popup-notifications'

type Notification = { type: PopupNotificationType; message: string }

export default function PopupNotificationHost() {
  const [notification, setNotification] = useState<Notification | null>(null)

  useEffect(() => {
    const show = (event: Event) => {
      const detail = (event as CustomEvent<Notification>).detail
      if (detail?.message) setNotification(detail)
    }
    window.addEventListener('app:popup-notification', show)
    return () => window.removeEventListener('app:popup-notification', show)
  }, [])

  if (!notification) return null
  const color = notification.type === 'success' ? '#15803d' : notification.type === 'error' ? '#b91c1c' : '#1d4ed8'
  const Icon = notification.type === 'success' ? CheckCircle2 : notification.type === 'error' ? CircleAlert : Info

  return (
    <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setNotification(null) }} style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'grid', placeItems: 'center', padding: 20, background: 'rgba(15,23,42,.48)', backdropFilter: 'blur(3px)' }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="popup-notification-title" style={{ position: 'relative', width: 'min(100%, 420px)', boxSizing: 'border-box', padding: '30px 26px 24px', borderRadius: 20, background: '#fff', boxShadow: '0 24px 80px rgba(15,23,42,.28)', textAlign: 'center', animation: 'popupNotificationIn .18s ease-out' }}>
        <div style={{ width: 58, height: 58, margin: '0 auto 16px', display: 'grid', placeItems: 'center', borderRadius: 999, background: `${color}14`, color }}><Icon size={30} strokeWidth={2.4} /></div>
        <h2 id="popup-notification-title" style={{ margin: '0 0 10px', color: '#0f172a', fontSize: 20, fontWeight: 800 }}>{notification.type === 'success' ? 'Berhasil' : notification.type === 'error' ? 'Perlu diperhatikan' : 'Informasi'}</h2>
        <p style={{ margin: '0 auto 22px', maxWidth: 340, color: '#475569', fontSize: 14, lineHeight: 1.65 }}>{notification.message}</p>
        <button type="button" autoFocus onClick={() => setNotification(null)} style={{ minWidth: 120, padding: '11px 20px', border: 0, borderRadius: 10, background: color, color: '#fff', fontSize: 14, fontWeight: 750, cursor: 'pointer' }}>Mengerti</button>
        <button type="button" aria-label="Tutup popup" onClick={() => setNotification(null)} style={{ position: 'absolute', top: 12, right: 12, display: 'grid', placeItems: 'center', width: 34, height: 34, border: 0, borderRadius: 9, background: '#f1f5f9', color: '#64748b', cursor: 'pointer' }}><X size={18} /></button>
      </section>
      <style>{'@keyframes popupNotificationIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}'}</style>
    </div>
  )
}
