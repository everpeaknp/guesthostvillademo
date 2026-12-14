'use client'

import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, ChevronDown, CreditCard, Heart, Minus, Plus, Star, Wallet } from 'lucide-react'
import DateRangePicker from './DateRangePicker.jsx'
import EsewaPaymentModal from './EsewaPaymentModal.jsx'
import PaddlePaymentModal from './PaddlePaymentModal.jsx'
import { plans, describePrice, formatNpr, stayMessage, MAP_ADD, rooms } from '../data/rooms.js'
import { waLink } from '../data/site.js'
import { addDays, blockedSetFor, fmtDate, nightsBetween, recordBookingInBackend, stayQuote } from '../lib/booking.js'
import { backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'

const nightsText = (n) => `${n} ${n === 1 ? 'night' : 'nights'}`
const range = (min, max) => `${formatNpr(min)} – ${max.toLocaleString('en-US')}`

function Stepper({ value, min, max, onChange, label }) {
  const btn =
    'grid h-8 w-8 place-items-center rounded-full border border-forest/20 text-forest transition hover:border-forest hover:bg-forest hover:text-cream disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-forest'
  return (
    <div className="flex items-center gap-2.5">
      <button type="button" aria-label={`Remove ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={btn}>
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="w-5 text-center text-sm font-bold text-forest" aria-live="polite">{value}</span>
      <button type="button" aria-label={`Add ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={btn}>
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}

export default function BookingPanel({
  room,
  guests,
  setGuests,
  plan,
  setPlan,
  checkIn,
  checkOut,
  setDates,
  panelRef,
  calendarOpen: controlledOpen,
  setCalendarOpen: setControlledOpen,
  onEnquire,
}) {
  const backend = useBackendData()
  const currentPlans = backend?.stays?.plans?.length ? backend.stays.plans : plans
  const allRooms = backend?.stays?.rooms?.length ? backend.stays.rooms : rooms
  const mapAdd = backend?.stays?.MAP_ADD ?? MAP_ADD
  const maxNights = backend?.stays?.MAX_NIGHTS
  const currentSite = backend?.site
  const cfg = backend?.stays?.roomDetailSettings ?? {}
  const vars = { review_count: currentSite?.reviewCountLabel || '379+', rating: currentSite?.reviewRating ?? 4.5 }
  const fill = (text, v) => String(text).replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m))
  const currentWhatsApp = (message) => backendWhatsAppLink(currentSite, message) ?? waLink(message)
  const [localOpen, setLocalOpen] = useState(false)
  const [groupOpen, setGroupOpen] = useState(false)
  const [esewaOpen, setEsewaOpen] = useState(false)
  const [paddleOpen, setPaddleOpen] = useState(false)
  const hoverCloseTimer = useRef(null)

  const calendarOpen = controlledOpen !== undefined ? controlledOpen : localOpen
  const setCalendarOpen = setControlledOpen || setLocalOpen

  const isDesktopHoverDevice = () =>
    typeof window !== 'undefined' &&
    window.innerWidth >= 1024 &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches

  const openCalendarOnHover = () => {
    if (!isDesktopHoverDevice()) return
    if (hoverCloseTimer.current) {
      clearTimeout(hoverCloseTimer.current)
      hoverCloseTimer.current = null
    }
    setCalendarOpen(true)
  }

  const closeCalendarOnLeave = () => {
    if (!isDesktopHoverDevice()) return
    if (hoverCloseTimer.current) clearTimeout(hoverCloseTimer.current)
    hoverCloseTimer.current = setTimeout(() => {
      setCalendarOpen(false)
    }, 180)
  }

  const blocked = useMemo(
    () => blockedSetFor(room, backend?.stays?.blockedNights, allRooms),
    [room, backend?.stays?.blockedNights, allRooms],
  )
  const nights = nightsBetween(checkIn, checkOut)
  const hasDates = nights > 0
  const hasAnyDate = Boolean(checkIn)
  const effectiveNights = hasDates ? nights : 1
  const effectiveCheckOut = checkOut || (checkIn ? addDays(checkIn, 1) : '')
  const price = describePrice(room, guests, plan, mapAdd)
  const quote = hasAnyDate ? stayQuote(room, guests, plan, effectiveNights, mapAdd) : null
  const ask = room.whatsappOnly

  const onDates = (ci, co) => {
    setDates(ci, co)
    if (ci && co) setCalendarOpen(false)
  }

  const dateSummary = hasDates
    ? `${fmtDate(checkIn, { day: 'numeric', month: 'short' })} – ${fmtDate(checkOut, { day: 'numeric', month: 'short' })}`
    : checkIn
      ? `${fmtDate(checkIn, { day: 'numeric', month: 'short' })} – Check-out`
      : 'Select date'

  return (
    <div ref={panelRef} id="book" className="scroll-mt-28">
      {/* Top price */}
      <div className="border-b border-forest/10 pb-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-display text-2xl font-bold leading-none tracking-tight text-forest sm:text-[1.75rem]">
              {price.perHeadAmount || price.main}
            </span>
            <span className="text-xs font-medium text-forest/65 sm:text-sm">
              {ask ? 'on WhatsApp' : 'per person'}
            </span>
          </div>
          {hasDates && !ask && quote && (
            <span className="rounded-full bg-forest/10 px-2.5 py-1 text-[0.7rem] font-bold text-forest">
              {nightsText(nights)} · {quote.kind === 'range' ? range(quote.min, quote.max) : formatNpr(quote.total)}
            </span>
          )}
        </div>
        {price.note && (
          <p className="mt-1 text-xs text-forest/55">
            {price.note}
          </p>
        )}
      </div>

      {/* Collapsible Group pricing / Meal plan */}
      <div className="border-b border-forest/10">
        <button
          type="button"
          onClick={() => setGroupOpen((v) => !v)}
          aria-expanded={groupOpen}
          className="flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold text-forest transition hover:text-forest/75 sm:text-sm"
        >
          <span>Group pricing</span>
          <ChevronDown className={`h-4 w-4 text-forest/60 transition ${groupOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <AnimatePresence initial={false}>
          {groupOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="space-y-2.5 pb-3">
                <div className="grid grid-cols-2 gap-2">
                  {currentPlans.map((item) => {
                    const on = plan === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPlan(item.id)}
                        aria-pressed={on}
                        className={`rounded-lg border px-3 py-2 text-left transition ${
                          on ? 'border-forest bg-forest text-cream' : 'border-forest/20 text-forest hover:border-forest'
                        }`}
                      >
                        <span className="block text-xs font-semibold">{item.label}</span>
                        <span className={`mt-0.5 block text-[0.7rem] ${on ? 'text-cream/75' : 'text-forest/55'}`}>{item.note}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs leading-relaxed text-forest/60">
                  Fits {room.minGuests === room.maxGuests ? room.maxGuests : `${room.minGuests}–${room.maxGuests}`} guests.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Grouped rounded input box: Guests + Select date (hovering the date row opens the calendar popover) */}
      <div className="relative mt-3 rounded-xl border border-forest/20 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-forest/15 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-bold text-forest">Guests</p>
            <p className="mt-0.5 truncate text-xs text-forest/55">
              {room.minGuests === room.maxGuests ? `${room.maxGuests} pax` : `${room.minGuests}–${room.maxGuests} pax`}
            </p>
          </div>
          <Stepper value={guests} min={room.minGuests} max={room.maxGuests} onChange={setGuests} label="guest" />
        </div>

        <div
          className="relative"
          onMouseEnter={openCalendarOnHover}
          onMouseLeave={closeCalendarOnLeave}
        >
          <button
            type="button"
            onClick={() => setCalendarOpen((v) => !v)}
            aria-expanded={calendarOpen}
            className="flex w-full items-center justify-between gap-3 rounded-b-xl px-3.5 py-2.5 text-left transition hover:bg-forest/[0.03]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <CalendarDays className="h-4 w-4 shrink-0 text-forest/65" aria-hidden="true" />
              <span className={`truncate text-sm font-semibold ${hasAnyDate ? 'text-forest' : 'text-forest/80'}`}>
                {dateSummary}
              </span>
            </span>
            <ChevronDown className={`h-4 w-4 shrink-0 text-forest/60 transition ${calendarOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>

          {/* Desktop: Hover calendar popover (lg and up) */}
          <div className="hidden lg:block">
            <AnimatePresence initial={false}>
              {calendarOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.22, 0.61, 0.36, 1] }}
                  className="absolute inset-x-0 top-full z-30 pt-2"
                >
                  <div className="rounded-2xl border border-forest/20 bg-white p-3 shadow-[0_22px_50px_rgba(20,45,33,0.18)]">
                    <DateRangePicker checkIn={checkIn} checkOut={checkOut} onChange={onDates} blocked={blocked} maxNights={maxNights} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet: Click-triggered inline dropdown menu (< lg) */}
      <div className="lg:hidden">
        <AnimatePresence initial={false}>
          {calendarOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-2.5 rounded-xl border border-forest/15 bg-white p-2.5 shadow-soft sm:p-3">
                <DateRangePicker checkIn={checkIn} checkOut={checkOut} onChange={onDates} blocked={blocked} maxNights={maxNights} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Total row - show only after full date selection in calendar */}
      {!ask && hasDates && quote && (
        <div className="mt-3 rounded-xl border border-forest/15 bg-cream/30 px-3.5 py-2.5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-xs font-semibold text-forest">
              Total ({nightsText(nights)} · {guests} {guests === 1 ? 'guest' : 'guests'})
            </span>
            <p className="font-display text-xl font-bold leading-none text-forest">
              {quote.kind === 'range' ? range(quote.min, quote.max) : formatNpr(quote.total)}
            </p>
          </div>
        </div>
      )}

      {/* Action buttons — Pay with eSewa & Pay with Paddle enabled only after selecting in calendar */}
      <div className="mt-3 space-y-2">
        {!ask && (
          <>
            <button
              type="button"
              disabled={!hasDates}
              onClick={() => {
                if (!hasDates) {
                  setCalendarOpen(true)
                  return
                }
                setCalendarOpen(false)
                setEsewaOpen(true)
              }}
              className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition ${
                hasDates
                  ? 'bg-[#60BB46] text-white shadow-sm hover:bg-[#52a43b]'
                  : 'cursor-not-allowed border border-forest/15 bg-forest/10 text-forest/45'
              }`}
            >
              <Wallet className="h-4 w-4" aria-hidden="true" />
              <span>
                {hasDates && quote
                  ? `Pay with eSewa · ${quote.kind === 'range' ? formatNpr(quote.min) : formatNpr(quote.total)}`
                  : checkIn
                    ? 'Select check-out date to pay'
                    : 'Select dates in calendar to pay'}
              </span>
            </button>

            <button
              type="button"
              disabled={!hasDates}
              onClick={() => {
                if (!hasDates) {
                  setCalendarOpen(true)
                  return
                }
                setCalendarOpen(false)
                setPaddleOpen(true)
              }}
              className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition ${
                hasDates
                  ? 'bg-[#0e141b] text-white shadow-sm hover:bg-[#1e293b]'
                  : 'cursor-not-allowed border border-forest/15 bg-forest/10 text-forest/45'
              }`}
            >
              <CreditCard className="h-4 w-4 text-[#ffdd00]" aria-hidden="true" />
              <span>
                {hasDates && quote
                  ? `Pay with Paddle · ${quote.kind === 'range' ? formatNpr(quote.min) : formatNpr(quote.total)}`
                  : 'Pay with Paddle (Card)'}
              </span>
            </button>
          </>
        )}

        {onEnquire && (
          <button
            type="button"
            onClick={onEnquire}
            className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-forest/20 bg-white px-4 text-sm font-semibold text-forest transition hover:border-forest hover:bg-white/50"
          >
            Enquire Now
          </button>
        )}
      </div>

      <EsewaPaymentModal
        open={esewaOpen}
        onClose={() => setEsewaOpen(false)}
        room={room}
        guests={guests}
        plan={plan}
        checkIn={checkIn}
        checkOut={checkOut}
        nights={nights}
        amount={quote ? (quote.kind === 'range' ? quote.min : quote.total) : room.price || 3500}
      />

      <PaddlePaymentModal
        open={paddleOpen}
        onClose={() => setPaddleOpen(false)}
        room={room}
        guests={guests}
        plan={plan}
        checkIn={checkIn}
        checkOut={checkOut}
        nights={nights}
        amount={quote ? (quote.kind === 'range' ? quote.min : quote.total) : room.price || 3500}
      />

      {/* Trust & social proof footer */}
      <div className="mt-4 divide-y divide-forest/10 border-t border-forest/10 pt-3 text-xs leading-relaxed text-forest/75">
        <p className="flex items-start gap-2.5 pb-2.5">
          <Star className="mt-0.5 h-4 w-4 shrink-0 fill-leaf text-leaf" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-forest">{fill(cfg.bookingTrust?.one?.strong || '{review_count} reviews on Google', vars)}</strong> — {fill(cfg.bookingTrust?.one?.text || 'travellers rate us {rating} out of 5', vars)}
          </span>
        </p>
        <p className="flex items-start gap-2.5 pt-2.5">
          <Heart className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-forest">{cfg.bookingTrust?.two?.strong || 'Confirmed directly by the villa team'}</strong> — {'Breakfast included every morning, one plate per guest. Attached bathroom with geyser hot water and free Wi-Fi.'}
          </span>
        </p>
      </div>
    </div>
  )
}
