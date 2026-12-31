'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, ArrowUpDown, SlidersHorizontal, X } from 'lucide-react'
import RangeSlider from './RangeSlider.jsx'
import RoomBento from './RoomBento.jsx'
import GuestTypeSelect from './GuestTypeSelect.jsx'
import { useStill } from './Parallax.jsx'
import { guestTotal, guestTypesFromQuery, resizeGuestTypes } from '../lib/guestTypes.js'
import { Button, CustomSelect } from './ui.jsx'
import {
  rooms, buildings, plans, MAX_GUESTS, MAP_ADD,
  recommendedFor, groupHint, describePrice, costSpan, buildingLabel,
} from '../data/rooms.js'
import { waLink } from '../data/site.js'
import { nightsBetween, stayQuery, stayQuote, todayISO } from '../lib/booking.js'
import { backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'

const shortPlan = { BB: 'Breakfast', MAP: 'Breakfast and a meal' }

const shortName = (room) => room.name.replace(/\s*\(.*\)$/, '').replace(/^Entire /, '')

/** Nightly price, or the whole stay once both dates are chosen. */
function priceLines(room, guests, plan, nights, mapAdd) {
  const price = describePrice(room, guests, plan, mapAdd)
  if (room.whatsappOnly) return [price.main, 'The team confirms it']
  if (nights > 0) {
    const quote = stayQuote(room, guests ?? room.defaultGuests, plan, nights, mapAdd)
    return [`NPR ${(quote.kind === 'range' ? quote.min : quote.total).toLocaleString('en-US')}${quote.kind === 'range' ? '+' : ''}`, `for ${nights} ${nights === 1 ? 'night' : 'nights'}`]
  }
  return [price.main, price.note]
}

/** One stay as a screen-filling card: three pictures or videos (src/data/roomMedia.js) over its name and price. The next one slides over it, and it steps back. */
function Stay({ room, index, href, best, lines, top, step }) {
  const still = useStill()
  const { scrollY } = useScroll()
  // How far the next card has come over this one, from 0 to 1.
  const covered = useTransform(scrollY, (y) => (step ? Math.min(1, Math.max(0, (y - (top + index * step)) / step)) : 0))
  const scale = useTransform(covered, [0, 1], [1, 0.92])
  const dim = useTransform(covered, [0, 1], [0, 0.35])
  const view = room.views?.length ? (room.views.length > 1 ? 'Mountain and city view' : room.views[0] === 'mountain' ? 'Mountain view' : 'City view') : null

  return (
    <motion.article style={still ? undefined : { scale }} className="stack-card group flex flex-col overflow-hidden rounded-[1.75rem] bg-white p-2.5 text-forest sm:p-3">
      <RoomBento room={room} eager={!index} className="min-h-0 flex-1" />
      <div className="grid gap-x-12 gap-y-4 px-3 pb-3 pt-5 sm:px-5 sm:pb-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="min-w-0">
          <h2 className="font-display text-[2rem] leading-[1] sm:text-[2.6rem] lg:text-5xl">
            <Link href={href} className="after:absolute after:inset-0 after:rounded-[1.75rem] focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-inset focus-visible:after:ring-sun">{shortName(room)}</Link>
          </h2>
          <p className="mt-2.5 text-lg leading-snug text-forest/80">{[room.capacity, room.bed, view].filter(Boolean).join(' · ')}</p>
          <p className="mt-1.5 hidden max-w-[64ch] text-base text-forest/75 lg:block">{room.blurb || room.intro}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="md:text-right">
            <span className="block text-2xl font-semibold tabular-nums leading-tight sm:text-[1.75rem]">{lines[0]}</span>
            <span className="text-base text-forest/75">{lines[1]}</span>
          </p>
          <span aria-hidden="true" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-sun px-6 text-base font-semibold text-forest-dark">
            View and book <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1.5" />
          </span>
        </div>
      </div>
      {best && <p className="pointer-events-none absolute left-6 top-6 rounded-full bg-sun px-3.5 py-1 text-sm font-semibold text-forest-dark">Best match</p>}
      <motion.div aria-hidden="true" style={still ? { display: 'none' } : { opacity: dim }} className="pointer-events-none absolute inset-0 bg-black" />
    </motion.article>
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
  const [guestTypes, setGuestTypes] = useState(null) // null = any group size
  const guests = guestTypes ? guestTotal(guestTypes) : null
  const setGuests = (total) => setGuestTypes((previous) => total == null ? null : resizeGuestTypes(previous, total, 1, maxGuests))
  const [plan, setPlan] = useState('BB')
  const [view, setView] = useState('any')
  const [priceMin, setPriceMin] = useState(0)
  const [priceMax, setPriceMax] = useState(PRICE_MAX)
  const [sort, setSort] = useState('best')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false)

  // Pick up what the guest entered in the homepage booking bar (?guests=&in=&out=)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const types = guestTypesFromQuery(q, 1, maxGuests)
    if (types) setGuestTypes(types)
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
  const nights = nightsBetween(checkIn, checkOut)
  // Where the pile of cards starts and how far apart two cards are, to know which one is being covered.
  const pile = useRef(null)
  const bar = useRef(null)
  const [measure, setMeasure] = useState({ top: 0, step: 0 })
  useEffect(() => {
    const read = () => {
      const card = pile.current?.firstElementChild
      if (!card) return
      const gap = parseFloat(getComputedStyle(pile.current).rowGap) || 0
      const stick = parseFloat(getComputedStyle(card).top) || 0
      setMeasure({ top: pile.current.getBoundingClientRect().top + window.scrollY - stick, step: card.offsetHeight + gap })
    }
    read()
    const resize = new ResizeObserver(read)
    resize.observe(document.body)
    return () => resize.disconnect()
  }, [visible])
  // A changed filter while far down the pile: go back to the first stay of the new list.
  const listed = visible.map((room) => room.id).join()
  const lastListed = useRef(listed)
  useEffect(() => {
    if (lastListed.current === listed) return
    lastListed.current = listed
    const results = document.getElementById('stay-results')
    if (results.getBoundingClientRect().top < 0) window.scrollTo({ top: results.getBoundingClientRect().top + window.scrollY - 96, behavior: 'instant' })
  }, [listed])
  // The panel under the floating bar closes on Escape and on a tap outside.
  useEffect(() => {
    if (!moreFiltersOpen) return undefined
    const outside = (event) => { if (!bar.current?.contains(event.target)) setMoreFiltersOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') { setMoreFiltersOpen(false); bar.current?.querySelector('[data-filter-toggle]:not([hidden])')?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', onKey) }
  }, [moreFiltersOpen])
  const hiddenAsk = priceActive && visible.some((room) => room.whatsappOnly)
  const guestNumberLabel = guests >= maxGuests ? `${maxGuests}+` : `${guests}`
  const guestLabel = guests == null ? 'Any size' : `${guestNumberLabel} ${guests === 1 ? 'guest' : 'guests'}`
  const shortDate = (iso) => new Date(`${iso}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const datesLabel = checkIn ? `${shortDate(checkIn)}${checkOut ? ` to ${shortDate(checkOut)}` : ''}` : 'Any dates'
  const dates = (style) => (
    <>
      <label className="min-w-0 text-[.9rem] leading-tight text-forest/75">Check in
        <input type="date" min={todayISO()} value={checkIn} onChange={(e) => { setCheckIn(e.target.value); if (checkOut && checkOut <= e.target.value) setCheckOut('') }} className={style} />
      </label>
      <label className="min-w-0 text-[.9rem] leading-tight text-forest/75">Check out
        <input type="date" min={checkIn || todayISO()} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={style} />
      </label>
    </>
  )
  const heading = 'mb-2 text-[.95rem] text-forest/75'
  const choice = 'min-h-11 flex-1 whitespace-nowrap rounded-full border border-forest/20 px-3 min-[380px]:px-5 text-[.95rem] leading-tight text-forest transition-colors hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-white'

  return (
    <section id="rooms" className="bg-white pb-16 md:pb-24">
      <div className="wrap-wide page-top">
        <h1 className="font-display type-air text-center text-forest">{staysData?.roomDetailSettings?.catalogTitle || 'Rooms & Stays'}</h1>
        <p className="mx-auto mt-4 max-w-[52ch] text-center text-lg text-forest/75">Two houses on the Sarangkot ridge. Every stay has breakfast, hot water and Wi-Fi.</p>

        {/* Floats at the top while the stays scroll under it. */}
        <aside ref={bar} aria-label="Filter stays" className="filter-bar">
          <div className="filter-pill">
            <button type="button" data-filter-toggle onClick={() => setMoreFiltersOpen((v) => !v)} aria-expanded={moreFiltersOpen} className="flex min-h-12 w-full items-center justify-between gap-3 pl-3 text-left md:hidden">
              <span className="min-w-0"><span className="block truncate text-base font-semibold leading-tight">{guests == null ? 'Any guests' : guestLabel}</span><span className="block truncate text-[.9rem] leading-tight text-forest/75">{datesLabel}</span></span>
              <span className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-forest px-4 text-[.95rem] font-semibold text-white">{moreFiltersOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}{moreFiltersOpen ? 'Close' : 'Filter'}</span>
            </button>
            <div className="hidden items-center gap-5 pl-4 md:grid md:grid-cols-[1.2fr_1fr_1fr_auto] lg:gap-7">
              <GuestTypeSelect value={guestTypes} onChange={setGuestTypes} maxGuests={maxGuests} allowAny />
              {dates('block h-6 w-full min-w-0 bg-transparent text-base text-forest')}
              <button type="button" data-filter-toggle onClick={() => setMoreFiltersOpen((v) => !v)} aria-expanded={moreFiltersOpen} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-forest px-5 text-base font-semibold text-white transition-colors hover:bg-forest-dark">
                {moreFiltersOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}{moreFiltersOpen ? 'Close' : 'More filters'}
              </button>
            </div>
          </div>
          {moreFiltersOpen && (
            <div data-lenis-prevent className="filter-panel">
              <div className="grid gap-4 md:hidden">
                <GuestTypeSelect value={guestTypes} onChange={setGuestTypes} maxGuests={maxGuests} allowAny />
                <div className="grid grid-cols-2 gap-3">{dates('mt-1 block h-11 w-full min-w-0 rounded-xl border border-forest/20 bg-white px-3 text-base text-forest')}</div>
              </div>
              <div className="grid gap-5 md:grid-cols-2 md:gap-x-10">
                <div role="group" aria-label={filterBox.planLabel || 'Meal plan'}><p className={heading}>Meals</p><div className="flex gap-2">
                  {currentPlans.map((item) => <button key={item.id} type="button" title={item.note} aria-pressed={plan === item.id} onClick={() => setPlan(item.id)} className={choice}>{shortPlan[item.id] ?? item.label}</button>)}
                </div></div>
                <div role="group" aria-label={filterBox.buildingLabel || 'Building'}><p className={heading}>House</p><div className="flex flex-wrap gap-2">
                  {[{ id: 'all', name: filterBox.bothBuildingsLabel || 'Both houses' }, ...currentBuildings].map((item) => (
                    <button key={item.id} type="button" aria-pressed={building === item.id} onClick={() => setBuilding(item.id)} className={choice}>{item.name.replace(/ Building$/, '')}</button>
                  ))}
                </div></div>
                <div role="group" aria-label={filterBox.viewLabel || 'View'}><p className={heading}>View</p><div className="flex flex-wrap gap-2">
                  {currentViewOptions.map((item) => <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)} className={choice}>{item.label.replace(/\s*\(.*\)$/, '')}</button>)}
                </div></div>
                <div>
                  <p className={heading}>NPR {priceText(priceMin)} to {priceText(priceMax)} a night</p>
                  <div className="px-2 pt-2"><RangeSlider min={0} max={PRICE_MAX} step={PRICE_STEP} value={[priceMin, priceMax]} onChange={([a, b]) => { setPriceMin(a); setPriceMax(b) }} labels={['Minimum price per night', 'Maximum price per night']} /></div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <button type="button" onClick={clearFilters} disabled={!activeCount} className="min-h-11 text-base text-forest underline underline-offset-4 disabled:opacity-40">Start again</button>
                <button type="button" onClick={() => setMoreFiltersOpen(false)} className="min-h-12 rounded-full bg-sun px-6 text-base font-semibold text-forest-dark">Show {visible.length} {visible.length === 1 ? 'stay' : 'stays'}</button>
              </div>
            </div>
          )}
        </aside>
        {activeHintText && <p className="mx-auto mt-5 max-w-[60ch] text-center text-base leading-snug text-forest/75">{activeHintText}</p>}

        <div id="stay-results" className="mt-8 flex px-2.5 lg:px-4 flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-base text-forest/75">
            {visible.length} {visible.length === 1 ? 'stay' : 'stays'}{guests != null ? ` for ${guestNumberLabel} ${guests === 1 ? 'guest' : 'guests'}` : ''}{hiddenAsk ? ', including WhatsApp rates' : ''}
            {activeCount > 0 && <button type="button" onClick={clearFilters} className="ml-4 min-h-11 text-forest underline underline-offset-4">Start again</button>}
          </p>
          <CustomSelect
            ariaLabel="Sort stays"
            value={sort}
            onChange={setSort}
            options={currentSorts.map((item) => ({ value: item.id, label: item.label }))}
            prefixIcon={<ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-forest/55" aria-hidden="true" />}
            triggerClassName="min-h-11 rounded-full border border-forest/20 bg-white px-4 text-[.95rem] text-forest hover:border-forest"
            menuAlign="right"
          />
        </div>

        <div ref={pile} className="stack mt-4">
          {visible.map((room, index) => (
            <Stay key={room.id} room={room} index={index} top={measure.top} step={measure.step}
              best={guests != null && index === 0 && sort === 'best'} lines={priceLines(room, guests, plan, nights, mapAdd)}
              href={`/rooms/${room.id}${stayQuery({ guests, guestTypes, plan, checkIn, checkOut })}`} />
          ))}
        </div>
        {visible.length === 0 && (
          <div className="py-16 text-center text-forest">
            <p className="text-xl">No stay fits all of these.</p>
            <button type="button" onClick={clearFilters} className="mt-4 min-h-11 rounded-full bg-sun px-6 font-semibold text-forest-dark">Start again</button>
          </div>
        )}

        <div className="mt-10 grid gap-5 rounded-[1.75rem] bg-forest shadow-soft p-7 text-white md:grid-cols-[1fr_auto] md:items-center md:p-10">
          <h2 className="font-display type-sub">{groupBanner.title || 'Coming as a group? Tell us how many and we’ll suggest rooms.'}</h2>
          <Button href={currentWhatsApp(groupBanner.whatsappText || "Hello G'Host Villa! I would like help planning a custom stay, group booking or full villa buyout.")} variant="light" className="w-full sm:w-auto">{groupBanner.ctaLabel || 'Ask on WhatsApp'}</Button>
        </div>
      </div>
    </section>
  )
}
