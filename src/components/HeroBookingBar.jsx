'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BedDouble, CalendarDays, Minus, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { CustomSelect } from './ui.jsx'
import { MAX_GUESTS, rooms } from '../data/rooms.js'
import { addDays, stayQuery, todayISO } from '../lib/booking.js'
import { useBackendData } from '../lib/backend.jsx'

export default function HeroBookingBar() {
  const backend = useBackendData()
  const maxGuests = Math.max(2, Math.min(20, backend?.stays?.MAX_GUESTS ?? MAX_GUESTS))
  const availableRooms = (backend?.stays?.rooms ?? rooms).filter((room) => room.catalog)
  const router = useRouter()
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [roomType, setRoomType] = useState('')
  const [guests, setGuests] = useState(2)
  const [guestsOpen, setGuestsOpen] = useState(false)
  const guestRef = useRef(null)
  const guestButton = useRef(null)
  const today = todayISO()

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
    const room = availableRooms.find((item) => item.id === roomType)
    router.push(`${room ? `/rooms/${room.id}` : '/rooms'}${stayQuery({ guests: Math.min(guests,maxGuests), checkIn, checkOut })}`)
  }
  const label = 'block text-[0.6rem] font-bold uppercase tracking-[0.15em] text-forest/55'
  const input = 'mt-1.5 block min-w-0 w-full bg-transparent text-[0.85rem] font-semibold text-forest outline-none sm:text-[0.9rem]'
  const step = 'grid h-9 w-9 place-items-center rounded-full border border-forest/20 text-forest transition hover:bg-forest hover:text-white disabled:opacity-30'

  return (
    <form onSubmit={submit} aria-label="Check availability" className="hero-booking-bar relative mx-auto w-full max-w-[1000px] cursor-auto text-left">
      <label className="hero-booking-field">
        <CalendarDays className="h-[1.1rem] w-[1.1rem] shrink-0 text-sun-text" aria-hidden="true" />
        <span className="min-w-0 flex-1"><span className={label}>Date in</span>
          <input aria-label="Check-in date" type="date" required min={today} value={checkIn} onChange={(event) => { setCheckIn(event.target.value); if (checkOut && event.target.value >= checkOut) setCheckOut('') }} className={input} /></span>
      </label>
      <label className="hero-booking-field">
        <CalendarDays className="h-[1.1rem] w-[1.1rem] shrink-0 text-sun-text" aria-hidden="true" />
        <span className="min-w-0 flex-1"><span className={label}>Date out</span>
          <input aria-label="Check-out date" type="date" required min={checkIn ? addDays(checkIn,1) : addDays(today,1)} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} className={input} /></span>
      </label>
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
        <button ref={guestButton} type="button" aria-label={`Guests: ${guests}. Adjust guests`} aria-expanded={guestsOpen} aria-controls="hero-guest-options" onClick={() => setGuestsOpen(!guestsOpen)} className="flex min-h-[76px] w-full items-center justify-center gap-2 px-4 text-forest transition hover:bg-forest/5">
          <SlidersHorizontal className="h-5 w-5" aria-hidden="true" /><span className="text-xs font-semibold">{guests}</span>
        </button>
        {guestsOpen && (
          <div id="hero-guest-options" className="hero-guest-menu absolute right-0 top-[calc(100%+0.65rem)] z-30 w-64 rounded-2xl border border-forest/10 bg-white p-5 shadow-xl">
            <p className="text-sm font-semibold text-forest">Guests</p>
            <div className="mt-3 flex items-center justify-between gap-4">
              <button type="button" aria-label="Remove guest" disabled={guests<=2} onClick={() => setGuests(Math.max(2,guests-1))} className={step}><Minus className="h-4 w-4" /></button>
              <span aria-live="polite" className="text-sm font-semibold text-forest">{guests} guests</span>
              <button type="button" aria-label="Add guest" disabled={guests>=maxGuests} onClick={() => setGuests(Math.min(maxGuests,guests+1))} className={step}><Plus className="h-4 w-4" /></button>
            </div>
            <button type="button" onClick={() => { setGuestsOpen(false); guestButton.current?.focus() }} className="mt-4 w-full rounded-full bg-forest py-2 text-xs font-bold text-white">Done</button>
          </div>
        )}
      </div>
      <button type="submit" className="hero-booking-search inline-flex min-h-[76px] items-center justify-center gap-2 bg-sun px-6 text-sm font-bold text-forest-dark transition hover:bg-sun-dark">
        <Search className="h-5 w-5" aria-hidden="true" /><span>Find a stay</span>
      </button>
    </form>
  )
}
