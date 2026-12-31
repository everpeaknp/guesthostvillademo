'use client'

import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { SEASON_KEY } from '../data/seasons.js'

const listeners = new Set()
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The chosen season's id, or '' for the usual look. The value lives on <html data-season>. */
export function useSeason() {
  return useSyncExternalStore(subscribe, () => document.documentElement.dataset.season ?? '', () => '')
}

const load = (src) => {
  const image = new Image()
  image.src = src
  return image.decode().catch(() => {})
}

let latest = 0

/** Change the season of the whole site. The new hero is loaded first, so the page fades straight into it. */
export async function setSeason(id) {
  const turn = ++latest
  try {
    if (id) localStorage.setItem(SEASON_KEY, id)
    else localStorage.removeItem(SEASON_KEY)
  } catch { /* private window: the season lasts until the page is reloaded */ }

  if (id && id !== 'spring' && document.querySelector('[data-hero]')) {
    await Promise.race([
      Promise.all(['hero', 'front'].map((name) => load(`/images/seasons/${name}-${id}.webp`))),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ])
    if (turn !== latest) return // another season was picked while this one was loading
  }

  const apply = () => {
    if (id) document.documentElement.dataset.season = id
    else delete document.documentElement.dataset.season
    flushSync(() => listeners.forEach((listener) => listener()))
  }
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply)
  else apply()
}
