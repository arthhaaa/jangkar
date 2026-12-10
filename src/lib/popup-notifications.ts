export type PopupNotificationType = 'success' | 'error' | 'info'

export function showPopupNotification(type: PopupNotificationType, message: string) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('app:popup-notification', { detail: { type, message } }))
}
