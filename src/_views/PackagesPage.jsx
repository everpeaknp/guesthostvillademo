'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Minus, Plus } from 'lucide-react'
import DateRangePicker from '../components/DateRangePicker.jsx'
import { rooms, plans, MAX_GUESTS, MAP_ADD, formatNpr, priceFor } from '../data/rooms.js'
import { site, waLink } from '../data/site.js'
import { backendMediaUrl, backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'
import { blockedSetFor, fmtDate, nightsBetween } from '../lib/booking.js'
import { guestAllocation, roomsAvailable } from '../lib/packageBooking.js'
import { normalizeRoomDetails, roomInclusions } from '../lib/roomDetails.js'

const coupleIds = ['mountain-view-room', 'city-view-room', 'suite']
const SPACES = [
  { id: 'couple', name: 'Couple rooms', note: '2 per room' },
  { id: 'group-section', name: 'Group rooms', note: '4 to 8 guests' },
  { id: 'villa-top-floor', name: 'Villa top', note: '2BHK floor' },
  { id: 'whole-villa', name: 'Whole villa', note: '12 to 15 guests' },
]

export default function PackagesPage({ initialPlan = 'BB' }) {
  const backend = useBackendData()
  const allRooms = useMemo(() => (backend?.stays?.rooms?.length ? backend.stays.rooms : rooms).map(normalizeRoomDetails), [backend?.stays?.rooms])
  const currentSite = backend?.site ?? site
  const mapAdd = backend?.stays?.MAP_ADD ?? MAP_ADD
  const [plan, setPlan] = useState(initialPlan)
  const [guests, setGuests] = useState(2)
  const [sharing, setSharing] = useState(false)
  const [space, setSpace] = useState('couple')
  const [preferred, setPreferred] = useState('mountain-view-room')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')

  useEffect(() => {
    const queryPlan = new URLSearchParams(window.location.search).get('plan')
    if (queryPlan === 'BB' || queryPlan === 'MAP') setPlan(queryPlan)
  }, [])

  const allocation = guestAllocation(guests, sharing)
  const singles = [preferred, ...coupleIds.filter((id) => id !== preferred)].map((id) => allRooms.find((r) => r.id === id)).filter(Boolean)
  const spaceRoom = allRooms.find((r) => r.id === space)
  const selectedRooms = space === 'couple' ? singles.slice(0, allocation.rooms ?? 3) : spaceRoom ? [spaceRoom] : []
  const hostRequired = allocation.hostRequired || selectedRooms.length === 0 || (space === 'couple'
    ? selectedRooms.length < allocation.rooms
    : guests < spaceRoom?.minGuests || guests > spaceRoom?.maxGuests)
  const nights = nightsBetween(checkIn, checkOut)
  const blocked = new Set(hostRequired ? [] : selectedRooms.flatMap((room) => [...blockedSetFor(room, backend?.stays?.blockedNights, allRooms)]))
  const available = nights > 0 && !hostRequired
    ? roomsAvailable(selectedRooms, checkIn, checkOut, backend?.stays?.blockedNights, allRooms)
    : null
  const lines = selectedRooms.map((room, index) => {
    const roomGuests = space === 'couple'
      ? Math.min(guests - index * 2, 2) + (sharing && index === 0 ? allocation.extraAdults : 0)
      : guests
    // In sharing mode the extra adult stays with the first couple.
    const count = space === 'couple' && sharing ? (index === 0 ? 2 + allocation.extraAdults : 2) : roomGuests
    return { room, guests: count, price: priceFor(room, count, plan, mapAdd) }
  })
  const exact = !hostRequired && lines.every((line) => line.price.kind === 'exact')
  const nightly = exact ? lines.reduce((sum, line) => sum + line.price.total, 0) : null
  const planInfo = plans.find((item) => item.id === plan)
  const allocationText = allocation.hallSharing
    ? 'More than 13 guests: floor bed mattresses on a sharing basis, with breakfast. The host confirms the layout and price.'
    : `${guests} guests = ${allocation.rooms} ${allocation.rooms === 1 ? 'room' : 'rooms'}${allocation.extraAdults ? ' with 1 couple + 1 extra adult sharing the first room' : ' (up to 2 guests per couple room)'}.`
  const message = [
    `Hello G'Host Villa! I'd like to check ${plan} / ${planInfo.label}.`,
    `${guests} guests. ${space === 'couple' ? allocationText : spaceRoom?.name || space}.`,
    allocation.hallSharing && space !== 'couple' ? allocationText : null,
    `Check-in: ${checkIn}; check-out: ${checkOut} (${nights} nights).`,
    !hostRequired ? `Rooms: ${lines.map((line) => `${line.room.name} (${line.guests} guests)`).join(', ')}.` : 'Please confirm the rooms and any shared hall floor mattresses.',
    nightly != null ? `Estimated stay total: ${formatNpr(nightly * nights)} on ${plan}.` : 'Please send the total rate for this layout.',
    'Please confirm availability.',
  ].filter(Boolean).join('\n')
  const enquiryHref = backendWhatsAppLink(currentSite, message) ?? waLink(message)

  const current = SPACES.find((item) => item.id === space)
  const total = nightly != null ? formatNpr(nightly * (nights || 1)) : 'Ask for price'
  const step = 'grid h-11 w-11 shrink-0 place-items-center rounded-full border border-strong/25 transition hover:border-strong disabled:pointer-events-none disabled:opacity-25'
  const choice = (on) => `min-h-11 rounded-xl border px-4 py-2.5 text-left text-sm transition ${on ? 'border-strong bg-strong text-white shadow-tile' : 'border-strong/10 bg-white shadow-tile hover:border-strong'}`
  const heading = 'text-base font-semibold'

  return (
    <div className="bg-white text-strong">
      <div className="wrap page-top section-pb">
        <h1 className="font-display font-semibold type-page">Packages</h1>
        <p className="mt-2 text-sm text-strong/60">{roomInclusions.join(' · ')}</p>

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-14">
          <div className="min-w-0 space-y-8">
            <div>
              <h2 className={heading}>Meal plan</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2" role="group" aria-label="Choose a meal package">
                {plans.map((item) => (
                  <button key={item.id} type="button" aria-pressed={plan === item.id} onClick={() => setPlan(item.id)} className={choice(plan === item.id)}>
                    <span className="block font-semibold">{item.short} · {item.label}</span>
                    <span className="block text-xs opacity-70">{item.note}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className={heading}>Guests</h2>
              <div className="mt-3 flex items-center gap-4">
                <button type="button" aria-label="Remove a guest" disabled={guests <= 2} onClick={() => setGuests(guests - 1)} className={step}><Minus className="h-4 w-4" aria-hidden="true" /></button>
                <span className="min-w-8 text-center text-2xl font-semibold tabular-nums" aria-live="polite">{guests}<span className="sr-only"> guests</span></span>
                <button type="button" aria-label="Add a guest" disabled={guests >= MAX_GUESTS} onClick={() => setGuests(guests + 1)} className={step}><Plus className="h-4 w-4" aria-hidden="true" /></button>
              </div>
              {allocation.hallSharing && <p className="mt-3 rounded-xl bg-sun/15 p-3 text-sm" aria-live="polite">{allocationText}</p>}
            </div>

            <div>
              <h2 className={heading}>Room type</h2>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Room or space">
                {SPACES.map((item) => (
                  <button key={item.id} type="button" aria-pressed={space === item.id} onClick={() => setSpace(item.id)} className={choice(space === item.id)}>
                    <span className="block font-semibold">{item.name}</span>
                    <span className="block text-xs opacity-70">{item.note}</span>
                  </button>
                ))}
              </div>
              {space !== 'couple' && <Link href={`/rooms/${space}`} className="mt-3 inline-block py-1 text-sm underline underline-offset-4">View {spaceRoom?.name}</Link>}
            </div>

            {space === 'couple' && !allocation.hallSharing && (
              <div>
                <h2 className={heading}>Preferred room</h2>
                <div className="mt-3 divide-y divide-black/10 border-y border-strong/10" role="group" aria-label="Preferred room">
                  {coupleIds.map((id) => {
                    const room = allRooms.find((item) => item.id === id)
                    if (!room) return null
                    return (
                      <div key={id} className="flex items-center gap-3">
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3">
                          <input type="radio" name="preferred" className="h-4 w-4 shrink-0 accent-strong" checked={preferred === id} onChange={() => setPreferred(id)} />
                          <img src={backendMediaUrl(room.image)} alt="" loading="lazy" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
                          <span className="min-w-0 flex-1 text-sm font-semibold">{room.name}</span>
                          <span className="shrink-0 text-sm">{formatNpr(priceFor(room, 2, plan, mapAdd).total)}</span>
                        </label>
                        <Link href={`/rooms/${id}`} aria-label={`View ${room.name}`} className="shrink-0 py-2 text-xs underline underline-offset-4">View</Link>
                      </div>
                    )
                  })}
                </div>
                <p className="mt-2 text-xs text-strong/60">Per night for 2 guests. A room with 1 guest is charged the same.</p>
                {guests % 2 === 1 && (
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Room arrangement">
                    {[false, true].map((value) => (
                      <button key={String(value)} type="button" aria-pressed={sharing === value} onClick={() => setSharing(value)} className={choice(sharing === value)}>
                        {value ? `${Math.floor(guests / 2)} ${guests === 3 ? 'room' : 'rooms'} + 1 extra adult` : `${Math.ceil(guests / 2)} separate rooms`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <aside id="your-dates" className="min-w-0 scroll-mt-24 rounded-2xl border border-strong/10 bg-white shadow-soft p-5 lg:sticky lg:top-24">
            <h2 className={`mb-3 ${heading}`}>Dates</h2>
            <DateRangePicker checkIn={checkIn} checkOut={checkOut} blocked={blocked} onChange={(start, end) => { setCheckIn(start); setCheckOut(end) }} />
            <div className="mt-4 border-t border-strong/10 pt-4" aria-live="polite">
              <p className="text-sm">{checkIn ? fmtDate(checkIn) : 'Check-in'} to {checkOut ? fmtDate(checkOut) : 'check-out'}</p>
              {!hostRequired
                ? lines.map((line) => <p key={line.room.id} className="mt-2 flex justify-between gap-3 text-sm"><span>{line.room.name} · {line.guests}</span><span className="shrink-0">{line.price.kind === 'exact' ? formatNpr(line.price.total) : 'Host confirms'}</span></p>)
                : <p className="mt-2 text-sm">{current.name} · {guests} guests. The host confirms layout and rate.</p>}
              <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-strong/10 pt-3"><span className="text-sm">{nights ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : 'Per night'}</span><span className="text-2xl font-semibold">{total}</span></p>
              {available === false && <p role="alert" className="mt-3 text-sm font-semibold text-meat">These rooms are unavailable for these dates.</p>}
              {nights > 0 && available !== false
                ? <a href={enquiryHref} target="_blank" rel="noopener noreferrer" className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-dark">Confirm on WhatsApp</a>
                : <button type="button" disabled className="mt-4 min-h-12 w-full rounded-full bg-strong/10 px-4 text-sm font-semibold text-strong/55">{available === false ? 'Change dates or rooms' : 'Select your dates'}</button>}
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
