'use client'

export { frontendMediaUrl as backendMediaUrl } from './media.js'

// Compatibility hook: views use their bundled src/data content exclusively.
export function useBackendData() {
  return null
}

export function backendWhatsAppLink(site, message) {
  const number = site?.whatsappNumber
  if (!number) return null
  const text = message || site.defaultWhatsappGreeting || ''
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}
