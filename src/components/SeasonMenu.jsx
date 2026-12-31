'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Droplet, Leaf, Snowflake, Sprout, Sun } from 'lucide-react'
import { seasons } from '../data/seasons.js'
import { setSeason, useSeason } from '../lib/season.js'

const icons = { spring: Sprout, monsoon: Droplet, autumn: Leaf, winter: Snowflake }

/** The season dropdown in the menu bar. It changes the colours and photos of the whole site. */
export default function SeasonMenu() {
  const season = useSeason()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const button = useRef(null)
  const chosen = seasons.find((item) => item.id === season)
  const Now = icons[season] ?? Sun

  useEffect(() => {
    if (!open) return undefined
    const onDown = (event) => !ref.current?.contains(event.target) && setOpen(false)
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    // Scrolling the page closes it, so it never floats over the content or leaves with a hiding menu bar.
    const from = window.scrollY
    const onScroll = () => Math.abs(window.scrollY - from) > 24 && setOpen(false)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const pick = (id) => {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
    if (id !== season) setSeason(id)
  }

  return (
    <div ref={ref} className="sm:relative" onBlur={(event) => event.relatedTarget && !ref.current.contains(event.relatedTarget) && setOpen(false)}>
      <button ref={button} type="button" aria-expanded={open} aria-controls="season-list" aria-label={`Season: ${chosen?.name ?? 'not chosen'}`} onClick={() => setOpen(!open)}
        className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 text-[1.1rem] font-semibold sm:px-1">
        <Now className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        <span className="hidden sm:inline">{chosen?.name ?? 'Season'}</span>
        <ChevronDown className={`hidden h-4 w-4 sm:block transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        /* On phones it hangs from the menu bar itself, so it stays inside the screen. It scrolls on short screens. */
        <div id="season-list" role="group" aria-label="Choose a season" data-lenis-prevent className="absolute right-3 top-[4.25rem] w-[20rem] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain sm:right-0 sm:top-[calc(100%+.75rem)] md:max-h-[calc(100dvh-5.5rem)] rounded-[1.75rem] bg-white p-2 text-forest shadow-[0_24px_60px_-12px_rgba(7,18,15,.35)] [text-shadow:none] sm:right-0">
          {seasons.map((item) => {
            const Ico = icons[item.id]
            return (
              <button key={item.id} type="button" aria-pressed={item.id === season} onClick={() => pick(item.id)} className="flex w-full items-center gap-3.5 rounded-[1.25rem] px-3 py-2.5 text-left transition-colors hover:bg-forest/10">
                <Ico className="h-5 w-5 shrink-0" strokeWidth={1.6} style={{ color: item.swatch[0] }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xl font-semibold leading-tight">{item.name}</span>
                  <span className="block font-body text-[.8rem] leading-snug text-forest/75">{item.months}, {item.temp}</span>
                </span>
                {item.id === season && <Check className="h-5 w-5 shrink-0" aria-hidden="true" />}
              </button>
            )
          })}
          {season && <button type="button" onClick={() => pick('')} className="mt-1 min-h-11 w-full rounded-[1.25rem] px-3 text-left font-body text-[.95rem] font-semibold transition-colors hover:bg-forest/10">Back to the usual look</button>}
          <p className="px-3 pb-2 pt-2 font-body text-[.8rem] leading-snug text-forest/75">Season photos are our own, recoloured.</p>
        </div>
      )}
    </div>
  )
}
