'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { MAX_GUESTS, plans } from '../data/rooms.js'
import { normalizeRoomDetails } from './roomDetails.js'

const BackendContext = createContext(null)

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const BACKEND_MEDIA_PREFIXES = ['/media/', '/images/', '/videos/']

export function backendMediaUrl(value) {
  if (
    typeof value !== 'string' ||
    !BACKEND_MEDIA_PREFIXES.some((prefix) => value.startsWith(prefix))
  ) {
    return value
  }
  return `${API_BASE_URL}${value}`
}

function resolveMediaUrls(value) {
  if (Array.isArray(value)) return value.map(resolveMediaUrls)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => {
        if (['MAX_GUESTS', 'maxGuests', 'minGuests', 'defaultGuests'].includes(key) && typeof item === 'number') {
          return [key, Math.min(MAX_GUESTS, item)]
        }
        if (['capacity', 'guests'].includes(key) && typeof item === 'string') {
          return [key, item.replace(/\b\d+\b/g, (number) => String(Math.min(MAX_GUESTS, Number(number))))]
        }
        return [key, resolveMediaUrls(item)]
      }),
    )
  }
  return backendMediaUrl(typeof value === 'string' ? value.replace(/Suite from NPR 4,500/g, 'Suite from NPR 4,800') : value)
}

export function BackendProvider({ children }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadContent() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/bootstrap/`, {
          signal: controller.signal,
        })
        if (!response.ok) {
          throw new Error(`Django API returned HTTP ${response.status}`)
        }
        const payload = await response.json()
        if (!payload || typeof payload !== 'object') {
          throw new Error('Django API returned an invalid bootstrap payload')
        }
        const resolved = resolveMediaUrls(payload)
        if (resolved.stays) {
          resolved.stays.plans = plans
          if (resolved.stays.rooms?.length) resolved.stays.rooms = resolved.stays.rooms.map(normalizeRoomDetails)
        }
        setData(resolved)
      } catch (error) {
        if (error?.name !== 'AbortError') {
          console.error('Unable to load site content from the Django backend.', error)
        }
      }
    }

    loadContent()
    return () => controller.abort()
  }, [])

  return <BackendContext.Provider value={data}>{children}</BackendContext.Provider>
}

export function useBackendData() {
  return useContext(BackendContext)
}

export function backendWhatsAppLink(site, message) {
  const number = site?.whatsappNumber
  if (!number) return null
  const text = message || site.defaultWhatsappGreeting || ''
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}
