'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ArrowUpDown, Bath, BedDouble, ChevronDown, Coffee, Minus, Mountain, Plus, RotateCcw, Search, SlidersHorizontal, Users, Wifi, X } from 'lucide-react'
import RangeSlider from './RangeSlider.jsx'
import RoomCard from './RoomCard.jsx'
import { Button, CustomSelect, Reveal } from './ui.jsx'
import {
  rooms, buildings, plans, MAX_GUESTS, MAP_ADD,
  recommendedFor, groupHint, describePrice, costSpan, buildingLabel,
} from '../data/rooms.js'
import { waLink } from '../data/site.js'
import { nightsBetween, stayQuery, stayQuote, todayISO } from '../lib/booking.js'
import { backendMediaUrl, backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'

function cardTag(room) {
  if (room.catalogBadge) return room.catalogBadge
  if (room.id === 'mountain-view-room') return 'Most popular'
  if (room.id === 'whole-villa' || room.id === 'group-section') return 'Best for groups'
  return room.badge
}

function StayCard({ room, availableBuildings, mapAdd, guests, plan, checkIn, checkOut }) {
  const price = describePrice(room, guests, plan, mapAdd)
  const nights = nightsBetween(checkIn, checkOut)
  const quote = nights > 0 && !room.whatsappOnly ? stayQuote(room, guests ?? room.defaultGuests, plan, nights, mapAdd) : null
  const href = `/rooms/${room.id}${stayQuery({ guests, plan, checkIn, checkOut })}`
  const tag = cardTag(room)
  const roomAmenities = [
    { icon: Wifi, label: 'Wi-Fi' },
    { icon: Bath, label: 'Hot water' },
    { icon: Coffee, label: plan === 'MAP' ? 'Meals' : 'Breakfast' },
    ...(room.views?.length ? [{ icon: Mountain, label: room.views.includes('mountain') ? 'Mountain view' : 'City view' }] : []),
  ]

  return (
    <Link href={href} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-forest/12 bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:border-forest/25 hover:shadow-warm">
      <div className="relative overflow-hidden bg-forest-dark">
        <img src={backendMediaUrl(room.image)} alt={room.alt} loading="lazy" className="aspect-[16/10] w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
        {tag && (
          <span className="absolute left-3.5 top-3.5 rounded-full bg-sun px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-white">
            {tag}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-sun-text">
          {room.building === 'both' ? 'Both buildings' : (availableBuildings.find((item) => item.id === room.building)?.name ?? buildingLabel(room))}
        </p>
        <h3 className="mt-1.5 font-display text-xl font-semibold leading-snug tracking-[-0.025em] text-forest">{room.name}</h3>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-forest/65">
          <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-forest/50" aria-hidden="true" />{room.capacity}</span>
          {room.bed && <span className="inline-flex items-center gap-1.5"><BedDouble className="h-3.5 w-3.5 text-forest/50" aria-hidden="true" />{room.bed}</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {roomAmenities.map(({ icon: Ico, label }) => (
            <span key={label} className="inline-flex items-center gap-1 rounded-full border border-forest/15 bg-white px-2.5 py-1 text-[0.7rem] font-medium text-forest/80">
              <Ico className="h-3 w-3 text-sun-text" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-forest/10 pt-4">
            <div className="min-w-0">
              <p className="font-display text-lg font-bold leading-none text-forest">
                {quote
                  ? (quote.kind === 'range' ? `NPR ${quote.min.toLocaleString('en-US')}+` : `NPR ${quote.total.toLocaleString('en-US')}`)
                  : price.main}
              </p>
              <p className="mt-1 truncate text-xs text-forest/55">
                {quote
                  ? `${nights} ${nights === 1 ? 'night' : 'nights'} · ${plan}`
                  : (room.whatsappOnly ? 'Custom quote' : `per night · ${plan}`)}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-forest transition group-hover:bg-sun group-hover:text-forest-dark">
              View &amp; book<ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}


const PRICE_MAX = 25000
const PRICE_STEP = 500
const sorts = [
  { id: 'best', label: 'Best match' },
  { id: 'low', label: 'Price: low to high' },
  { id: 'high', label: 'Price: high to low' },
]
const viewOptions = [
  { id: 'any', label: 'Any view' },
  { id: 'mountain', label: 'Mountain view (MV)' },
  { id: 'city', label: 'City view (CV)' },
]

const priceText = (n) => (n >= PRICE_MAX ? `${PRICE_MAX.toLocaleString('en-US')}+` : n.toLocaleString('en-US'))

function Option({ name, checked, onChange, children, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1.5 text-sm text-forest/80">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-1 accent-forest" />
      <span>{children}{hint && <small className="block text-xs text-forest/55">{hint}</small>}</span>
    </label>
  )
}

function BookingBar({ availableBuildings, maxGuests, building, setBuilding, checkIn, setCheckIn, checkOut, setCheckOut, guests, setGuests }) {
  const [isCompact, setIsCompact] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const bookingBarRef = useRef(null)

  useEffect(() => {
    if (!bookingBarRef.current) return
    const dockY = window.scrollY + bookingBarRef.current.getBoundingClientRect().top
    const updateCompactState = () => setIsCompact(window.scrollY >= dockY)
    updateCompactState()
    window.addEventListener('scroll', updateCompactState, { passive: true })
    return () => window.removeEventListener('scroll', updateCompactState)
  }, [])

  const submit = (event) => {
    event.preventDefault()
    setMobileOpen(false)
    document.getElementById('stay-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const buildingName = building === 'all' ? 'Any space' : (availableBuildings.find((b) => b.id === building)?.name ?? 'Any space')
  const dateText = checkIn && checkOut ? `${checkIn.slice(5)} → ${checkOut.slice(5)}` : checkIn ? checkIn.slice(5) : 'Add dates'
  const guestCountLabel = guests >= maxGuests ? `${maxGuests}+` : `${guests}`
  const guestText = guests == null ? 'Any guests' : `${guestCountLabel} ${guests === 1 ? 'guest' : 'guests'}`

  return (
    <div ref={bookingBarRef} className={`sticky top-0 z-30 border-b border-forest/10 bg-white/95 backdrop-blur-md transition-all duration-300 ${isCompact ? 'shadow-md shadow-forest/5' : ''}`}>
      {/* Mobile compact search pill */}
      <div className="px-4 py-2 sm:px-8 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between gap-2.5 rounded-full border border-forest/15 bg-white px-3.5 py-2.5 text-left shadow-soft"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sun text-forest-dark">
              <Search className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-forest">{buildingName}</span>
              <span className="block truncate text-[0.7rem] text-forest/60">{dateText} · {guestText}</span>
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-forest/15 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.08em] text-forest">
            {mobileOpen ? <><X className="h-3 w-3" aria-hidden="true" />Close</> : 'Search'}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 0.61, 0.36, 1] }}
              className="overflow-visible"
            >
              <form onSubmit={submit} className="mt-2.5 grid gap-px rounded-2xl border border-forest/15 bg-forest/15 p-px shadow-soft" aria-label="Search G’Host stays mobile">
                <div className="rounded-t-2xl bg-white px-4 py-3">
                  <span className="block text-[0.62rem] font-bold uppercase tracking-[0.14em] text-forest/55">Stay type</span>
                  <CustomSelect
                    ariaLabel="Stay type"
                    value={building}
                    onChange={setBuilding}
                    options={[
                      { value: 'all', label: 'Any G’Host space' },
                      ...availableBuildings.map((b) => ({ value: b.id, label: b.name })),
                    ]}
                    triggerClassName="mt-1 text-sm font-semibold text-forest"
                  />
                </div>
                <div className="grid grid-cols-1 gap-px bg-forest/15 min-[380px]:grid-cols-2">
                  <label className="min-w-0 bg-white px-4 py-3">
                    <span className="block text-[0.62rem] font-bold uppercase tracking-[0.14em] text-forest/55">Check in</span>
                    <input aria-label="Check in" type="date" min={todayISO()} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="mt-1 w-full min-w-0 bg-transparent text-xs font-semibold text-forest outline-none" />
                  </label>
                  <label className="min-w-0 bg-white px-4 py-3">
                    <span className="block text-[0.62rem] font-bold uppercase tracking-[0.14em] text-forest/55">Check out</span>
                    <input aria-label="Check out" type="date" min={checkIn || todayISO()} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="mt-1 w-full min-w-0 bg-transparent text-xs font-semibold text-forest outline-none" />
                  </label>
                </div>
                <div className="flex items-center justify-between bg-white px-4 py-3">
                  <span className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-forest/55">Guests</span>
                  <div className="flex items-center gap-3 font-semibold text-forest">
                    <button type="button" aria-label="Remove guest" onClick={() => setGuests((c) => (c == null || c <= 2 ? null : c - 1))} className="grid h-8 w-8 place-items-center rounded-full border border-forest/20">−</button>
                    <span className="min-w-8 text-center text-sm">{guests == null ? 'Any' : guestCountLabel}</span>
                    <button type="button" aria-label="Add guest" onClick={() => setGuests((c) => (c == null ? 2 : Math.min(maxGuests, c + 1)))} className="grid h-8 w-8 place-items-center rounded-full border border-forest/20">+</button>
                  </div>
                </div>
                <div className="rounded-b-2xl bg-white p-2.5">
                  <button type="submit" className="min-h-11 w-full rounded-full bg-sun px-6 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-sun-dark">Find a stay</button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Desktop horizontal bar */}
      <form onSubmit={submit} className={`relative mx-auto hidden ${isCompact ? 'max-w-[1120px]' : 'max-w-[1440px]'} px-5 transition-all duration-300 sm:px-8 lg:px-12 lg:grid lg:grid-cols-[1.25fr_1fr_1fr_0.75fr_auto] lg:divide-x lg:divide-forest/10`} aria-label="Search G’Host stays">
        <div className={`pr-5 transition-all duration-300 ${isCompact ? 'py-2.5' : 'py-3.5'}`}>
          <span className={`block text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55 ${isCompact ? 'hidden' : ''}`}>Stay type</span>
          <CustomSelect
            ariaLabel="Stay type"
            value={building}
            onChange={setBuilding}
            options={[
              { value: 'all', label: 'Any G’Host space' },
              ...availableBuildings.map((b) => ({ value: b.id, label: b.name })),
            ]}
            triggerClassName={`${isCompact ? '' : 'mt-1'} font-semibold text-forest`}
          />
        </div>
        <label className={`px-5 transition-all duration-300 ${isCompact ? 'py-2.5' : 'py-3.5'}`}>
          <span className={`block text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55 ${isCompact ? 'hidden' : ''}`}>Check in</span>
          <input aria-label="Check in" type="date" min={todayISO()} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className={`${isCompact ? '' : 'mt-1'} w-full bg-transparent font-semibold text-forest outline-none`} />
        </label>
        <label className={`px-5 transition-all duration-300 ${isCompact ? 'py-2.5' : 'py-3.5'}`}>
          <span className={`block text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55 ${isCompact ? 'hidden' : ''}`}>Check out</span>
          <input aria-label="Check out" type="date" min={checkIn || todayISO()} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={`${isCompact ? '' : 'mt-1'} w-full bg-transparent font-semibold text-forest outline-none`} />
        </label>
        <div className={`px-5 transition-all duration-300 ${isCompact ? 'py-2.5' : 'py-3.5'}`}>
          <span className={`block text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55 ${isCompact ? 'hidden' : ''}`}>Guests</span>
          <div className={`${isCompact ? '' : 'mt-1'} flex items-center justify-between font-semibold text-forest`}>
            <button type="button" aria-label="Remove guest" onClick={() => setGuests((c) => (c == null || c <= 2 ? null : c - 1))} className="grid h-7 w-7 place-items-center rounded-full border border-forest/20 transition hover:bg-forest hover:text-cream">−</button>
            <span>{guests == null ? 'Any' : guestCountLabel}</span>
            <button type="button" aria-label="Add guest" onClick={() => setGuests((c) => (c == null ? 2 : Math.min(maxGuests, c + 1)))} className="grid h-7 w-7 place-items-center rounded-full border border-forest/20 transition hover:bg-forest hover:text-cream">+</button>
          </div>
        </div>
        <div className="flex items-center py-2 pl-5">
          <button type="submit" className={`w-full rounded-full bg-sun px-7 text-sm font-bold uppercase tracking-[0.12em] text-white transition hover:bg-sun-dark ${isCompact ? 'min-h-10' : 'min-h-12'}`}>Find a stay</button>
        </div>
      </form>
    </div>
  )
}

export default function Rooms() {
  const backend = useBackendData()
  const staysData = backend?.stays
  const currentSite = backend?.site
  const currentRooms = staysData?.rooms?.length ? staysData.rooms : rooms
  const currentBuildings = staysData?.buildings?.length ? staysData.buildings : buildings
  const currentPlans = staysData?.plans?.length ? staysData.plans : plans
  const maxGuests = Math.min(MAX_GUESTS, staysData?.MAX_GUESTS ?? MAX_GUESTS)
  const mapAdd = staysData?.MAP_ADD ?? MAP_ADD
  const currentRecommendedFor = (guestCount) => {
    const rule = staysData?.recommendationRules?.find(
      (item) => guestCount >= item.minGuests && guestCount <= item.maxGuests,
    )
    const ids = rule?.staySlugs ?? recommendedFor(guestCount).map((room) => room.id)
    return ids.map((id) => currentRooms.find((room) => room.id === id)).filter((room) => room && guestCount <= room.maxGuests)
  }
  const currentWhatsApp = (message) => backendWhatsAppLink(currentSite, message) ?? waLink(message)
  const groupBanner = staysData?.roomDetailSettings?.groupBanner ?? {}
  const filterBox = staysData?.roomDetailSettings?.filterBox ?? {}
  const currentSorts = filterBox.sortOptions?.length ? filterBox.sortOptions : sorts
  const currentViewOptions = filterBox.viewOptions?.length ? filterBox.viewOptions : viewOptions
  const [building, setBuilding] = useState('all')
  const [guests, setGuests] = useState(null) // null = any group size
  const [plan, setPlan] = useState('BB')
  const [view, setView] = useState('any')
  const [priceMin, setPriceMin] = useState(0)
  const [priceMax, setPriceMax] = useState(PRICE_MAX)
  const [sort, setSort] = useState('best')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false)

  // Pick up what the guest entered in the homepage booking bar (?guests=&in=&out=)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const g = Number(q.get('guests'))
    if (g >= 1 && g <= maxGuests) setGuests(g)
    const i = q.get('in'), o = q.get('out')
    if (i && i >= todayISO()) { setCheckIn(i); if (o && o > i) setCheckOut(o) }
  }, [])

  const currentRule = useMemo(() => {
    if (guests == null) return null
    return staysData?.recommendationRules?.find(
      (item) => guests >= item.minGuests && guests <= item.maxGuests,
    ) ?? null
  }, [guests, staysData])
  const activeHintText = guests == null ? null : ([3, 4, 6].includes(guests) || guests > 13 ? groupHint(guests) : (currentRule?.hintText || groupHint(guests)))

  const priceActive = priceMin > 0 || priceMax < PRICE_MAX

  const visible = useMemo(() => {
    const pool = guests == null ? currentRooms.filter((room) => room.catalog) : currentRecommendedFor(guests)
    const list = pool.filter((room) => {
      if (building !== 'all' && room.building !== 'both' && room.building !== building) return false
      if (view !== 'any' && !(room.views ?? []).includes(view)) return false
      if (priceActive) {
        const span = costSpan(room, guests, plan, mapAdd)
        if (span && (span.max < priceMin || (priceMax < PRICE_MAX && span.min > priceMax))) return false
      }
      return true
    })
    if (sort === 'best') return list
    const key = (room) => costSpan(room, guests, plan, mapAdd)?.min ?? Number.POSITIVE_INFINITY
    return [...list].sort((a, b) => (sort === 'low' ? key(a) - key(b) : (costSpan(b, guests, plan, mapAdd)?.max ?? -1) - (costSpan(a, guests, plan, mapAdd)?.max ?? -1)))
  }, [building, guests, plan, view, priceMin, priceMax, priceActive, sort, currentRooms, staysData, mapAdd])

  const clearFilters = () => { setBuilding('all'); setGuests(null); setPlan('BB'); setView('any'); setPriceMin(0); setPriceMax(PRICE_MAX); setSort('best'); setCheckIn(''); setCheckOut('') }
  const activeCount = [building !== 'all', guests != null, plan !== 'BB', view !== 'any', priceActive, checkIn || checkOut].filter(Boolean).length
  const hiddenAsk = priceActive && visible.some((room) => room.whatsappOnly)
  const guestNumberLabel = guests >= maxGuests ? `${maxGuests}+` : `${guests}`
  const guestLabel = guests == null ? 'Any size' : `${guestNumberLabel} ${guests === 1 ? 'guest' : 'guests'}`
  const dateInput = 'mt-1.5 w-full border border-forest/20 bg-white px-3 py-2 text-sm font-semibold normal-case tracking-normal text-forest outline-none focus:border-forest'

  return (
    <section id="rooms" className="bg-white pb-12 pt-[4.5rem] md:pb-16">
      <BookingBar
        availableBuildings={currentBuildings}
        maxGuests={maxGuests}
        building={building}
        setBuilding={setBuilding}
        checkIn={checkIn}
        setCheckIn={setCheckIn}
        checkOut={checkOut}
        setCheckOut={setCheckOut}
        guests={guests}
        setGuests={setGuests}
      />
      <div className="mx-auto w-full max-w-[1440px] px-4 pt-4 sm:px-8 lg:px-12">
        <Reveal className="flex flex-col gap-3 border-b border-forest/10 pb-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
          <div>
            <p className="label !mb-0.5">{staysData?.roomDetailSettings?.catalogEyebrow || 'Sarangkot, Pokhara'}</p>
            <h1 className="font-display font-semibold text-forest type-page">{staysData?.roomDetailSettings?.catalogTitle || 'Rooms & Stays'}</h1>
          </div>
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
            <p className="text-xs font-semibold text-forest/65 sm:text-sm">{visible.length} {visible.length === 1 ? 'stay' : 'stays'}{guests != null ? ` for ${guestNumberLabel} ${guests === 1 ? 'guest' : 'guests'}` : ''}{hiddenAsk ? ' · includes WhatsApp rates' : ''}</p>
            <CustomSelect
              ariaLabel="Sort stays"
              value={sort}
              onChange={setSort}
              options={currentSorts.map((item) => ({ value: item.id, label: item.label }))}
              prefixIcon={<ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-forest/55" aria-hidden="true" />}
              triggerClassName="rounded-full border border-forest/15 bg-white px-3.5 py-2 text-xs font-semibold text-forest hover:border-forest/35"
              menuAlign="right"
            />
          </div>
        </Reveal>

        <div className="mt-4 grid gap-5 sm:mt-5 sm:gap-6 lg:grid-cols-[290px_minmax(0,1fr)] lg:items-start xl:grid-cols-[310px_minmax(0,1fr)] xl:gap-8">
          {/* Filters live on the left in the same boxed style as the mini menu */}
          <div className="lg:sticky lg:top-24">
            <div className="flex items-center gap-2 lg:hidden">
              <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen}
                className="flex flex-1 items-center justify-between rounded-2xl border border-forest/20 bg-white px-4 py-3 text-sm font-bold text-forest shadow-soft">
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>Filters</span>
                  {activeCount > 0 && (
                    <span className="rounded-full bg-sun px-2 py-0.5 text-[0.68rem] font-bold text-forest-dark">
                      {activeCount}
                    </span>
                  )}
                </span>
                {filtersOpen ? <Minus className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              </button>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-2xl border border-forest/15 bg-white px-3.5 text-xs font-semibold text-forest shadow-soft transition hover:bg-sun"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            <aside aria-label="Filter stays" className={`${filtersOpen ? 'block' : 'hidden'} no-scrollbar mt-3 overflow-hidden rounded-2xl border border-forest/15 bg-forest/10 p-px shadow-soft lg:mt-0 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto`}>
              <div className="space-y-px">
                <div className="flex items-center justify-between bg-white px-5 py-3.5">
                  <h2 className="font-display text-lg font-semibold text-forest">{filterBox.heading || 'Filter by'}</h2>
                  {activeCount > 0 && (
                    <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-forest transition hover:bg-sun">
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />Reset
                    </button>
                  )}
                </div>

                <div className="bg-white px-5 py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <label className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55">{filterBox.guestsLabel || 'Guests'}</label>
                    <span className="text-xs font-semibold text-forest">{guestLabel}</span>
                  </div>
                  <div className="mt-3">
                    <RangeSlider min={0} max={maxGuests} step={1} value={guests ?? 0} onChange={(n) => setGuests(n === 0 ? null : Math.max(2, n))} labels={['Number of guests']} />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[0.7rem] text-forest/50"><span>Any</span><span>{maxGuests}</span></div>
                  {activeHintText && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-forest/12 bg-forest/[0.03] p-2.5 text-[0.72rem] leading-relaxed text-forest/80">
                      <span>{activeHintText}</span>
                    </div>
                  )}
                </div>

                <div className="bg-white px-5 py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <label className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55">{filterBox.priceLabel || 'Price / night'}</label>
                    <span className="text-xs font-semibold text-forest">NPR {priceText(priceMin)} – {priceText(priceMax)}</span>
                  </div>
                  <div className="mt-3">
                    <RangeSlider min={0} max={PRICE_MAX} step={PRICE_STEP} value={[priceMin, priceMax]} onChange={([a, b]) => { setPriceMin(a); setPriceMax(b) }} labels={['Minimum price per night', 'Maximum price per night']} />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[0.7rem] text-forest/50"><span>NPR 0</span><span>{priceText(PRICE_MAX)}</span></div>
                </div>

                <div role="group" aria-labelledby="filter-building" className="bg-white px-5 py-4">
                  <p id="filter-building" className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55">{filterBox.buildingLabel || 'Building'}</p>
                  <div className="mt-2 space-y-1">
                    {[{ id: 'all', name: filterBox.bothBuildingsLabel || 'Both buildings' }, ...currentBuildings].map((item) => (
                      <Option key={item.id} name="building" checked={building === item.id} onChange={() => setBuilding(item.id)}>{item.name}</Option>
                    ))}
                  </div>
                </div>

                <div className="bg-white px-5 py-3">
                  <button
                    type="button"
                    onClick={() => setMoreFiltersOpen((v) => !v)}
                    aria-expanded={moreFiltersOpen}
                    className="flex w-full items-center justify-between py-1 text-xs font-bold uppercase tracking-[0.12em] text-forest/75 hover:text-forest"
                  >
                    <span>{filterBox.moreLabel || 'More filters'}</span>
                    <ChevronDown className={`h-4 w-4 transition ${moreFiltersOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {moreFiltersOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
                      className="space-y-px overflow-hidden"
                    >
                      <div role="group" aria-labelledby="filter-view" className="bg-white px-5 py-4">
                        <p id="filter-view" className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55">{filterBox.viewLabel || 'View'}</p>
                        <div className="mt-2 space-y-1">
                          {currentViewOptions.map((item) => <Option key={item.id} name="view" checked={view === item.id} onChange={() => setView(item.id)}>{item.label}</Option>)}
                        </div>
                      </div>

                      <div role="group" aria-labelledby="filter-plan" className="bg-white px-5 py-4">
                        <p id="filter-plan" className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest/55">{filterBox.planLabel || 'Meal plan'}</p>
                        <div className="mt-2 space-y-1">
                          {currentPlans.map((item) => <Option key={item.id} name="plan" checked={plan === item.id} onChange={() => setPlan(item.id)} hint={item.note}>{item.label} ({item.short})</Option>)}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="bg-white p-3 lg:hidden">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="min-h-10 w-full rounded-full bg-forest px-5 text-xs font-bold uppercase tracking-[0.12em] text-cream transition hover:bg-forest-dark"
                  >
                    Show {visible.length} {visible.length === 1 ? 'stay' : 'stays'}
                  </button>
                </div>
              </div>
            </aside>
          </div>

          <div id="stay-results">
            <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
              {visible.map((room, index) => {
                const isComboStay = !room.catalog || room.kind === 'combo' || (room.includes?.length ?? 0) > 1
                const badgeText = isComboStay
                  ? (room.catalogBadge || room.badge || 'Recommended Combo')
                  : (guests != null && index === 0 ? 'Best match' : undefined)
                return (
                  <motion.div
                    key={room.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25), ease: [0.22, 0.61, 0.36, 1] }}
                    className="h-full"
                  >
                    <RoomCard
                      room={room}
                      href={`/rooms/${room.id}${stayQuery({ guests, plan, checkIn, checkOut })}`}
                      showIcons
                      plan={plan}
                      badgeText={badgeText}
                    />
                  </motion.div>
                )
              })}
              {visible.length === 0 && (
                <div className="col-span-full rounded-2xl border border-forest/15 bg-white/50 p-8 text-center text-forest/75 sm:p-10">
                  <p className="font-medium">No stays match your current filters.</p>
                  <button type="button" onClick={clearFilters} className="mt-4 inline-flex items-center gap-2 rounded-full bg-sun px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-sun-dark">Reset filters</button>
                </div>
              )}
            </div>
          </div>
        </div>

        <Reveal className="mt-8 grid gap-5 rounded-2xl bg-forest p-5 text-cream sm:mt-10 sm:gap-6 sm:p-7 md:grid-cols-[1fr_auto] md:items-center md:p-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-sun">{groupBanner.eyebrow || 'Group or custom stay?'}</p>
            <h2 className="mt-1.5 font-display font-semibold sm:mt-2 type-sub">{groupBanner.title || 'Tell us your group size and we’ll suggest the best fit.'}</h2>
          </div>
          <Button href={currentWhatsApp(groupBanner.whatsappText || "Hello G'Host Villa! I would like help planning a custom stay, group booking or full villa buyout.")} variant="light" className="w-full sm:w-auto">{groupBanner.ctaLabel || 'Ask on WhatsApp'}</Button>
        </Reveal>
      </div>
    </section>
  )
}
