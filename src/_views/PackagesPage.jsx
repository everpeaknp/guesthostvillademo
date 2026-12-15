'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, Users } from 'lucide-react'
import { CustomSelect, PageHeader } from '../components/ui.jsx'
import DateRangePicker from '../components/DateRangePicker.jsx'
import { rooms, plans, MAX_GUESTS, MAP_ADD, formatNpr, priceFor } from '../data/rooms.js'
import { site, waLink } from '../data/site.js'
import { backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'
import { blockedSetFor, fmtDate, nightsBetween } from '../lib/booking.js'
import { guestAllocation, roomsAvailable } from '../lib/packageBooking.js'
import { normalizeRoomDetails, roomInclusions } from '../lib/roomDetails.js'

const coupleIds = ['mountain-view-room', 'city-view-room', 'suite']
const field = 'min-h-12 rounded-xl border border-forest/20 bg-white px-3.5 py-3 text-base font-medium text-forest hover:border-sage hover:bg-forest/[0.02]'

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
    ? 'Shared rooms + hall floor beds/mattresses. Breakfast included every morning, one plate per guest. The host confirms the sleeping layout and price.'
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

  return (
    <div className="bg-white text-forest">
      <PageHeader eyebrow="Room packages" title="Choose BB or MAP" text="Choose your meals, guest count, rooms and dates. Both packages include breakfast every morning." />
      <section className="section-pb">
        <div className="wrap">
          <div className="grid gap-4 md:grid-cols-2" role="group" aria-label="Choose a meal package">
            {plans.map((item) => (
              <button key={item.id} type="button" aria-pressed={plan === item.id} onClick={() => setPlan(item.id)} className={`rounded-2xl border-2 p-6 text-left transition ${plan === item.id ? 'border-forest bg-forest/5' : 'border-forest/15 hover:border-forest/40'}`}>
                <span className="flex items-center justify-between gap-3"><span className="text-sm font-bold text-sun-text">{item.short}</span>{plan === item.id && <Check className="h-5 w-5" aria-hidden="true" />}</span>
                <h2 className="mt-2 font-display text-2xl font-semibold">{item.label}</h2>
                <p className="mt-3 text-sm leading-relaxed text-forest/75">{item.note}</p>
                <p className="mt-2 text-sm text-forest/65">{item.id === 'BB' ? 'Lunch and dinner are ordered separately.' : 'One main meal in addition to your morning breakfast. The meal supplement is included in the displayed MAP rate.'}</p>
              </button>
            ))}
          </div>

          <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
            <div className="min-w-0">
              <h2 className="font-display type-sub font-semibold">Guests and room allocation</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label htmlFor="package-guests" className="text-sm font-semibold">Guests</label>
                  <CustomSelect id="package-guests" ariaLabel="Package guests" className="package-select mt-2" value={guests} onChange={setGuests} triggerClassName={field}
                    options={Array.from({ length: MAX_GUESTS - 1 }, (_, i) => ({ value: i + 2, label: `${i + 2} guests` }))} />
                </div>
                <div className="min-w-0">
                  <label htmlFor="package-space" className="text-sm font-semibold">Room / space option</label>
                  <CustomSelect id="package-space" ariaLabel="Room / space option" className="package-select mt-2" value={space} onChange={setSpace} triggerClassName={field}
                    options={[
                      { value: 'couple', label: 'Couple rooms (2 guests per room)' },
                      { value: 'group-section', label: 'Group rooms' },
                      { value: 'villa-top-floor', label: 'Villa top (private 2BHK floor)' },
                      { value: 'whole-villa', label: 'Whole villa / shared rooms' },
                    ]} />
                </div>
              </div>
              {space === 'couple' && !allocation.hallSharing && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label htmlFor="package-preferred" className="text-sm font-semibold">Preferred room category</label>
                    <CustomSelect id="package-preferred" ariaLabel="Preferred room category" className="package-select mt-2" value={preferred} onChange={setPreferred} triggerClassName={field}
                      options={coupleIds.flatMap((id) => { const room = allRooms.find((item) => item.id === id); return room ? [{ value: id, label: room.name }] : [] })} />
                  </div>
                  {guests % 2 === 1 && (
                    <fieldset>
                      <legend className="text-sm font-semibold">Room arrangement</legend>
                      <label className="mt-3 flex items-center gap-2 text-sm"><input type="radio" name="sharing" checked={!sharing} onChange={() => setSharing(false)} />{Math.ceil(guests / 2)} separate rooms</label>
                      <label className="mt-3 flex items-center gap-2 text-sm"><input type="radio" name="sharing" checked={sharing} onChange={() => setSharing(true)} />{Math.floor(guests / 2)} {guests === 3 ? 'room' : 'rooms'} + 1 extra adult sharing</label>
                    </fieldset>
                  )}
                </div>
              )}
              <div className="mt-5 rounded-xl bg-forest/5 p-5" aria-live="polite">
                <p className="flex items-center gap-2 font-semibold"><Users className="h-5 w-5" aria-hidden="true" />{guests} guests</p>
                <p className="mt-2 text-sm leading-relaxed">{allocationText}</p>
                {space !== 'couple' && <p className="mt-2 text-sm">Selected space: {spaceRoom?.name}. The couple-room calculation is a guide; this space has its own layout and capacity.</p>}
                {hostRequired && <p className="mt-2 text-sm font-semibold">Ask the host to confirm a suitable room / shared-bed layout and rate for your group.</p>}
              </div>
              <p className="mt-3 text-sm text-forest/65">2 guests = 1 couple room · 4 guests = 2 couple rooms · 6 guests = 3 couple rooms. Room categories can be combined, subject to availability.</p>

              <h2 className="mt-10 font-display type-sub font-semibold">Room types and nightly rates</h2>
              <p className="mt-2 text-sm text-forest/65">Couple-room rates below are for 2 guests. Extra adults and meal supplements appear in your selected layout.</p>
              <p className="mt-2 text-sm text-forest/65">Each couple room has a minimum two-person room rate, including when one guest uses a second room.</p>
              <div className="mt-4 overflow-x-auto rounded-xl border border-forest/15">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">BB and MAP room rates for two guests per night</caption>
                  <thead className="bg-forest/5"><tr><th className="p-4">Room</th><th className="p-4">BB</th><th className="p-4">MAP</th></tr></thead>
                  <tbody>{coupleIds.map((id) => {
                    const room = allRooms.find((item) => item.id === id)
                    if (!room) return null
                    return <tr key={id} className="border-t border-forest/10"><th scope="row" className="p-4 font-semibold"><Link className="underline underline-offset-4" href={`/rooms/${id}`}>{room.name}{id === 'mountain-view-room' ? ' (MV)' : id === 'city-view-room' ? ' (CV)' : ''}</Link></th><td className="whitespace-nowrap p-4">{formatNpr(priceFor(room, 2, 'BB', mapAdd).total)}</td><td className="whitespace-nowrap p-4">{formatNpr(priceFor(room, 2, 'MAP', mapAdd).total)}</td></tr>
                  })}</tbody>
                </table>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-forest/15 p-4"><h3 className="font-semibold">Group rooms</h3><p className="mt-2 text-sm text-forest/75">Shared group accommodation. Choose your guest count and ask for the room layout and total rate.</p><Link href="/rooms/group-section" className="mt-3 inline-block text-sm underline underline-offset-4">View group rooms</Link></div>
                <div className="rounded-xl border border-forest/15 p-4"><h3 className="font-semibold">Villa top</h3><p className="mt-2 text-sm text-forest/75">Private 2BHK top floor with interlocking bedrooms, living area and kitchen. Rate depends on guest count.</p><Link href="/rooms/villa-top-floor" className="mt-3 inline-block text-sm underline underline-offset-4">View villa top</Link></div>
              </div>
              <p className="mt-5 rounded-xl bg-sun/10 p-4 text-sm leading-relaxed"><strong>More than 13 guests:</strong> shared rooms with hall floor beds/mattresses, including breakfast every morning, one plate per guest. The host confirms the layout and price.</p>
              <ul className="mt-6 space-y-2 text-sm">{roomInclusions.map((item) => <li key={item} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden="true" />{item}</li>)}</ul>
            </div>

            <aside className="min-w-0 rounded-2xl border border-forest/15 p-4 sm:p-5 lg:sticky lg:top-24">
              <h2 className="font-display text-xl font-semibold">Check your dates</h2>
              <p className="mb-5 mt-2 text-sm text-forest/65">Choose check-in, then check-out.</p>
              <DateRangePicker checkIn={checkIn} checkOut={checkOut} blocked={blocked} onChange={(start, end) => { setCheckIn(start); setCheckOut(end) }} />
              <div className="mt-5 border-t border-forest/15 pt-4" aria-live="polite">
                <p className="font-semibold">{plan} · {planInfo.label}</p>
                <p className="mt-2 text-sm">{checkIn ? fmtDate(checkIn) : 'Select check-in'} → {checkOut ? fmtDate(checkOut) : 'Select check-out'}</p>
                {!hostRequired && lines.map((line) => <p key={line.room.id} className="mt-3 text-sm">{line.room.name} · {line.guests} {line.guests === 1 ? 'guest' : 'guests'}<br /><span className="text-forest/65">{line.price.kind === 'exact' ? `${formatNpr(line.price.total)} / night` : 'Rate confirmed by the host'}</span></p>)}
                {nightly != null && <p className="mt-4 text-lg font-semibold">{formatNpr(nightly * (nights || 1))}<span className="ml-1 text-sm font-normal">{nights ? `for ${nights} ${nights === 1 ? 'night' : 'nights'}` : '/ night'}</span></p>}
                {available === false && <p role="alert" className="mt-3 text-sm font-semibold text-meat">This room combination is unavailable for these dates. Change your dates or room option.</p>}
                {available === true && <p className="mt-3 text-sm text-forest/75">No recorded date conflicts for these rooms. The host confirms availability.</p>}
                {nights > 0 && hostRequired && <p className="mt-3 text-sm text-forest/75">The host needs to confirm date availability for this group layout.</p>}
                {nights > 0 && available !== false ? <a href={enquiryHref} target="_blank" rel="noopener noreferrer" className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-forest px-4 text-center text-sm font-semibold text-white hover:bg-forest-dark">Confirm dates on WhatsApp</a> : <button type="button" disabled className="mt-5 min-h-12 w-full rounded-full bg-forest/30 px-4 text-sm font-semibold text-white">{available === false ? 'Change dates or rooms' : 'Select your stay dates'}</button>}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  )
}
