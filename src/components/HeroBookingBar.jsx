'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { BedDouble, Search, Users, X } from 'lucide-react'
import { CustomSelect } from './ui.jsx'
import HeroDateField from './HeroDateField.jsx'
import { GuestTypeFields } from './GuestTypeSelect.jsx'
import { MAX_GUESTS, rooms } from '../data/rooms.js'
import { fmtDate, stayQuery } from '../lib/booking.js'
import { lockScroll } from '../lib/smoothScroll.js'
import { useBackendData } from '../lib/backend.jsx'
import { DEFAULT_GUEST_TYPES, guestTotal, guestTypesSummary } from '../lib/guestTypes.js'

export default function HeroBookingBar() {
  const backend = useBackendData()
  const maxGuests = Math.max(2, Math.min(MAX_GUESTS, backend?.stays?.MAX_GUESTS ?? MAX_GUESTS))
  const availableRooms = (backend?.stays?.rooms ?? rooms).filter((room) => room.catalog)
  const router = useRouter()
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [roomType, setRoomType] = useState('')
  const [guestTypes, setGuestTypes] = useState(DEFAULT_GUEST_TYPES)
  const guests = guestTotal(guestTypes)
  const [guestsOpen, setGuestsOpen] = useState(false)
  const guestRef = useRef(null)
  const guestButton = useRef(null)
  const [activeDate, setActiveDate] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const mobileTrigger = useRef(null)
  const mobilePanel = useRef(null)

  const closeMobile = () => {
    setActiveDate(null)
    setGuestsOpen(false)
    setMobileOpen(false)
  }

  useEffect(() => {
    if (!mobileOpen) return undefined
    lockScroll(true)
    const frame = requestAnimationFrame(() => mobilePanel.current?.querySelector('button')?.focus())
    const desktop = window.matchMedia('(min-width: 1024px)')
    const resize = () => { if (desktop.matches) closeMobile() }
    desktop.addEventListener('change', resize)
    return () => {
      cancelAnimationFrame(frame)
      desktop.removeEventListener('change', resize)
      lockScroll(false)
      mobileTrigger.current?.focus({ preventScroll: true })
    }
  }, [mobileOpen])

  useEffect(() => {
    if (!guestsOpen) return
    const dismiss = (event) => { if (!guestRef.current?.contains(event.target)) setGuestsOpen(false) }
    const escape = (event) => {
      if (event.key === 'Escape') { setGuestsOpen(false); guestButton.current?.focus() }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [guestsOpen])

  const submit = (event) => {
    event.preventDefault()
    setActiveDate(null)
    setGuestsOpen(false)
    setMobileOpen(false)
    router.push(`${roomType ? `/rooms/${roomType}` : '/rooms'}${stayQuery({ guests, guestTypes, checkIn, checkOut: checkIn && checkOut > checkIn ? checkOut : '' })}`)
  }
  const label = 'block text-[0.6rem] font-bold uppercase tracking-[0.15em] text-forest/55'

  const searchForm = (
    <form onSubmit={submit} aria-label="Check availability" className={`hero-booking-bar relative mx-auto w-full max-w-[960px] cursor-auto text-left ${mobileOpen ? 'hero-booking-mobile-open' : ''}`}>
      <HeroDateField mode="in" active={activeDate} setActive={setActiveDate} checkIn={checkIn} checkOut={checkOut} onChange={(start,end) => { setCheckIn(start); setCheckOut(end) }} />
      <HeroDateField mode="out" active={activeDate} setActive={setActiveDate} checkIn={checkIn} checkOut={checkOut} onChange={(start,end) => { setCheckIn(start); setCheckOut(end) }} />
      <div className="hero-booking-field hero-room-select">
        <BedDouble className="h-[1.1rem] w-[1.1rem] shrink-0 text-sun-text" aria-hidden="true" />
        <div className="min-w-0 flex-1"><span className={label}>Room type</span>
          <CustomSelect
            ariaLabel="Room type"
            value={roomType}
            onChange={setRoomType}
            options={[{ value: '', label: 'All rooms' }, ...availableRooms.map((room) => ({ value: room.id, label: room.name }))]}
            triggerClassName="mt-1.5 min-h-6 text-[0.85rem] font-semibold text-forest hover:text-sun-text sm:text-[0.9rem]"
          />
        </div>
      </div>
      <div ref={guestRef} className="hero-booking-guests relative flex bg-white">
        {mobileOpen ? (
          <div className="w-full py-4">
            <p className="mb-3 text-sm font-semibold text-forest">Guest types</p>
            <GuestTypeFields value={guestTypes} onChange={setGuestTypes} maxGuests={maxGuests} />
          </div>
        ) : (
        <button ref={guestButton} type="button" aria-label={`Guests: ${guests}. ${guestTypesSummary(guestTypes)}`} aria-expanded={guestsOpen} aria-controls="hero-guest-options" onClick={() => { setActiveDate(null); setGuestsOpen(!guestsOpen) }} className="flex min-h-[64px] w-full items-center justify-start gap-2 px-3 text-forest transition hover:bg-forest/5">
          <Users className="h-5 w-5 shrink-0 text-sun-text" aria-hidden="true" /><span className="text-left"><span className="block text-[0.6rem] font-bold uppercase tracking-[0.15em] text-forest/55">People</span><span className="mt-1.5 block whitespace-nowrap text-sm font-semibold">{guests} guests</span></span>
        </button>
        )}
        {guestsOpen && (
          <div id="hero-guest-options" className="hero-guest-menu absolute right-0 top-[calc(100%+0.65rem)] z-30 w-[min(18rem,calc(100vw-2.5rem))] rounded-2xl border border-forest/10 bg-white p-5 shadow-xl">
            <p className="text-sm font-semibold text-forest">Guests</p>
            <div className="mt-3">
              <GuestTypeFields value={guestTypes} onChange={setGuestTypes} maxGuests={maxGuests} />
            </div>
            <button type="button" onClick={() => { setGuestsOpen(false); guestButton.current?.focus() }} className="mt-4 w-full rounded-full bg-forest py-2 text-xs font-bold text-white">Done</button>
          </div>
        )}
      </div>
      <button type="submit" className="hero-booking-search inline-flex min-h-[64px] items-center justify-center gap-2 bg-sun px-4 text-sm font-bold text-forest-dark transition hover:bg-sun-dark">
        <Search className="h-5 w-5" aria-hidden="true" /><span>Find a stay</span>
      </button>
    </form>
  )

  return (
    <>
      <button ref={mobileTrigger} type="button" aria-haspopup="dialog" aria-expanded={mobileOpen} aria-controls={mobileOpen ? 'mobile-stay-search' : undefined} onClick={() => setMobileOpen(true)} className="hero-mobile-search mx-auto flex min-h-16 w-full max-w-sm items-center justify-between gap-4 rounded-full border border-white/35 bg-white/95 py-2 pl-5 pr-2 text-left text-forest shadow-soft backdrop-blur-md transition hover:bg-white focus-visible:outline-sun lg:hidden">
        <span className="min-w-0">
          <span className="block text-sm font-semibold">Find your stay</span>
          <span className="mt-0.5 block truncate text-xs text-forest/60">{checkIn ? `${fmtDate(checkIn, { day: 'numeric', month: 'short' })}${checkOut ? ` – ${fmtDate(checkOut, { day: 'numeric', month: 'short' })}` : ''}` : 'Choose dates'} · {guests} guests</span>
        </span>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sun text-forest-dark"><Search className="h-5 w-5" aria-hidden="true" /></span>
      </button>
      {mobileOpen ? createPortal(
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-forest-dark/45 p-2 backdrop-blur-sm sm:items-center sm:p-5" onClick={(event) => { if (event.target === event.currentTarget) closeMobile() }}>
          <div ref={mobilePanel} id="mobile-stay-search" role="dialog" aria-modal="true" aria-labelledby="mobile-stay-title" data-lenis-prevent className="max-h-[calc(100dvh-1rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-3xl bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 text-left shadow-2xl" onKeyDown={(event) => {
            if (activeDate) return
            if (event.key === 'Escape') {
              if (mobilePanel.current?.querySelector('[aria-haspopup="listbox"][aria-expanded="true"]')) return
              event.stopPropagation()
              closeMobile()
            }
            if (event.key === 'Tab') {
              const buttons = [...mobilePanel.current.querySelectorAll('button:not(:disabled)')].filter((button) => button.getClientRects().length)
              const first = buttons[0], last = buttons[buttons.length - 1]
              if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
              else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
            }
          }}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div><p className="text-xs font-medium text-sun-text">Your hilltop escape</p><h2 id="mobile-stay-title" className="mt-1 text-xl font-semibold text-forest">Find your stay</h2></div>
              <button type="button" aria-label="Close stay search" onClick={closeMobile} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest/5 text-forest transition hover:bg-forest/10"><X className="h-5 w-5" /></button>
            </div>
            {searchForm}
          </div>
        </div>, document.body,
      ) : searchForm}
    </>
  )
}
