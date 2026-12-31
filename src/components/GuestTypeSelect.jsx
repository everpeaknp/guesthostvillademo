'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Minus, Plus, Users } from 'lucide-react'
import { MAX_GUESTS } from '../data/rooms.js'
import { GUEST_TYPES, guestTotal, guestTypesSummary, normalizeGuestTypes } from '../lib/guestTypes.js'

export function GuestTypeFields({ value, onChange, minGuests = 1, maxGuests = MAX_GUESTS }) {
  const counts = normalizeGuestTypes(value, minGuests, maxGuests)
  const total = guestTotal(counts)
  const step = 'grid h-11 w-11 shrink-0 place-items-center rounded-full border border-forest/20 text-forest transition hover:border-forest hover:bg-forest hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-forest'
  return (
    <div role="group" aria-label="Guest types" className="min-w-0 space-y-3">
      {GUEST_TYPES.map(({ key, label, singular }) => (
        <div key={key} className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-forest">{label}</span>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" aria-label={`Remove ${singular}`} disabled={counts[key] === 0 || total <= minGuests} onClick={() => onChange({ ...counts, [key]: counts[key] - 1 })} className={step}><Minus className="h-4 w-4" aria-hidden="true" /></button>
            <span aria-live="polite" aria-label={`${label}: ${counts[key]}`} className="min-w-5 text-center text-sm font-semibold tabular-nums text-forest">{counts[key]}</span>
            <button type="button" aria-label={`Add ${singular}`} disabled={total >= maxGuests} onClick={() => onChange({ ...counts, [key]: counts[key] + 1 })} className={step}><Plus className="h-4 w-4" aria-hidden="true" /></button>
          </div>
        </div>
      ))}
      <p className="border-t border-forest/10 pt-3 text-xs text-forest/60" aria-live="polite">{total} {total === 1 ? 'guest' : 'guests'} total · {minGuests}–{maxGuests} per stay</p>
    </div>
  )
}

export default function GuestTypeSelect({ value, onChange, minGuests = 1, maxGuests = MAX_GUESTS, allowAny = false, className = '' }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const trigger = useRef(null)
  const panelId = useId()
  const total = value ? guestTotal(value) : null

  useEffect(() => {
    if (!open) return undefined
    const dismiss = (event) => { if (!root.current?.contains(event.target)) setOpen(false) }
    const escape = (event) => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus({ preventScroll: true }) }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape) }
  }, [open])

  return (
    <div ref={root} className={`relative min-w-0 ${className}`} onBlur={(event) => { if (!root.current?.contains(event.relatedTarget)) setOpen(false) }}>
      <button ref={trigger} type="button" aria-label={total == null ? 'Guests: any. Choose guest types' : `Guests: ${total}. ${guestTypesSummary(value)}`} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-forest">
        <span className="flex min-w-0 items-center gap-2"><Users className="h-5 w-5 shrink-0 text-sun-text" aria-hidden="true" /><span className="min-w-0"><span className="block text-sm font-semibold">{total == null ? 'Any guests' : `${total} ${total === 1 ? 'guest' : 'guests'}`}</span>{value && <span className="block truncate text-[0.8125rem] text-forest/60">{guestTypesSummary(value)}</span>}</span></span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={panelId} data-lenis-prevent className="relative z-50 mt-2 max-h-[65dvh] w-full overflow-y-auto overscroll-contain rounded-2xl border border-sage/60 bg-[#fffef9] p-3 shadow-xl sm:absolute sm:right-0 sm:top-full sm:w-[min(19rem,calc(100vw-2rem))] sm:p-4">
          <p className="mb-4 text-sm font-semibold text-forest">Guest types</p>
          <GuestTypeFields value={value} onChange={onChange} minGuests={minGuests} maxGuests={maxGuests} />
          <div className="mt-4 flex items-center gap-3">
            {allowAny && <button type="button" onClick={() => { onChange(null); setOpen(false); trigger.current?.focus() }} className="min-h-11 text-xs font-semibold text-forest underline underline-offset-4">Any guests</button>}
            <button type="button" onClick={() => { if (!value) onChange(normalizeGuestTypes(undefined, minGuests, maxGuests)); setOpen(false); trigger.current?.focus() }} className="min-h-11 flex-1 rounded-full bg-forest px-4 text-sm font-semibold text-white">Done</button>
          </div>
        </div>
      )}
    </div>
  )
}
