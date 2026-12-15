'use client'

import { lucideByName } from '../lib/lucideByName'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BedDouble, Building2, CalendarCheck, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Coffee, CreditCard, DoorOpen,
  Eye, Heart, Images, KeyRound, Mail, MapPin, MessageCircle, Mountain, Send, Share2, ShieldCheck, Sparkles, Star, Sun, User,
  Users, Utensils, Wallet, Wifi, Bath, Wine, X, ArrowRight,
} from 'lucide-react'
import { Stars } from '../components/Icons.jsx'
import RoomCard from '../components/RoomCard.jsx'
import { Button, Reveal } from '../components/ui.jsx'
import CtaBanner from '../components/CtaBanner.jsx'
import BookingPanel from '../components/BookingPanel.jsx'
import { guestTotal, guestTypesFromQuery, guestTypesSummary, normalizeGuestTypes } from '../lib/guestTypes.js'
import EsewaPaymentModal from '../components/EsewaPaymentModal.jsx'
import PaddlePaymentModal from '../components/PaddlePaymentModal.jsx'
import {
  rooms, buildingLabel, describePrice, rateTable, formatNpr, stayMessage, MAP_ADD, plans, mapAddFor,
} from '../data/rooms.js'
import { reviews } from '../data/reviews.js'
import { faqs } from '../data/faq.js'
import { gallery as siteGallery } from '../data/gallery.js'
import { site, waLink } from '../data/site.js'
import { normalizeRoomDetails, roomFeatureList, roomInclusions, isCancellationClaim } from '../lib/roomDetails.js'
import { blockedSetFor, fmtDate, nightsBetween, parseISO, rangeBlocked, recordBookingInBackend, stayQuery, stayQuote, todayISO } from '../lib/booking.js'
import { backendMediaUrl, backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'
import { fetchWishlistFromBackend, isStayWishlisted, toggleStayWishlist, WISHLIST_EVENT } from '../lib/wishlist.js'

const cellText = (result) => {
  if (result.kind === 'ask') return 'On WhatsApp'
  if (result.kind === 'range') {
    const pp = result.perPersonMin ? ` (${formatNpr(result.perPersonMin)}–${result.perPersonMax.toLocaleString('en-US')} / head)` : ''
    return `${formatNpr(result.min)} – ${result.max.toLocaleString('en-US')}${pp}`
  }
  const pp = result.perPerson ? ` (${formatNpr(result.perPerson)} / head)` : ''
  return `${formatNpr(result.total)}${pp}`
}

// Picks a lucide icon that matches a feature line (supports optional "IconName | Text" from the Admin Panel)
function parseFeatureLine(rawText) {
  const str = String(rawText ?? '')
  if (str.includes('|')) {
    const [maybeIcon, ...rest] = str.split('|')
    const iconName = maybeIcon.trim()
    const cleanText = rest.join('|').trim()
    const CustomIcon = lucideByName(iconName, null)
    if (CustomIcon && cleanText) {
      return { Icon: CustomIcon, text: cleanText }
    }
  }
  const t = str.toLowerCase()
  let Icon = Sparkles
  if (t.includes('wi-fi') || t.includes('wifi')) Icon = Wifi
  else if (t.includes('bathroom') || t.includes('hot water')) Icon = Bath
  else if (t.includes('breakfast')) Icon = Coffee
  else if (t.includes('restro') || t.includes('bar')) Icon = Wine
  else if (t.includes('view')) Icon = Mountain
  else if (t.includes('sleeps') || t.includes('guest') || t.includes('group')) Icon = Users
  else if (t.includes('bedroom') || t.includes('bed')) Icon = BedDouble
  return { Icon, text: str }
}

/** Collapsible FAQ list matching the rounded bordered card UI. */
function Accordion({ items }) {
  const [open, setOpen] = useState(0)
  return (
    <ul className="space-y-2.5">
      {items.map((item, index) => {
        const isOpen = open === index
        return (
          <li
            key={item.title}
            className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
              isOpen ? 'border-forest/35 shadow-soft' : 'border-forest/15 hover:border-forest/30'
            }`}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? -1 : index)}
                className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left"
              >
                <span className="min-w-0 flex-1 text-[0.95rem] font-semibold leading-snug text-forest">
                  {item.title}
                </span>
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-transform duration-300 ${
                    isOpen
                      ? 'rotate-180 border-sun bg-sun text-white'
                      : 'border-forest/15 bg-white text-forest'
                  }`}
                >
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
            </h3>
            {isOpen && (
              <div className="border-t border-forest/10 px-5 pb-4 pt-3 text-sm leading-relaxed text-forest/70">
                {item.body}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Numbered vertical timeline (the "itinerary" of a stay). */
function Timeline({ items }) {
  const [open, setOpen] = useState(0)
  return (
    <ol className="relative">
      {items.map((item, index) => {
        const isOpen = open === index
        const last = index === items.length - 1
        const Ico = item.icon
        return (
          <li key={item.title} className="relative flex gap-4 pb-2">
            {!last && <span aria-hidden="true" className="absolute left-[1.0625rem] top-10 bottom-0 w-px bg-forest/15" />}
            <span className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold transition ${isOpen ? 'bg-sun text-forest-dark' : 'bg-white text-forest'}`}>{index + 1}</span>
            <div className="min-w-0 flex-1 pb-4">
              <h3>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : index)} className="flex w-full items-center gap-3 pt-1.5 text-left">
                  <span className="min-w-0 flex-1 font-semibold leading-snug text-forest">{item.title}</span>
                  {Ico && <Ico className="hidden h-4 w-4 shrink-0 text-sun-text sm:block" aria-hidden="true" />}
                  <ChevronDown className={`h-4 w-4 shrink-0 text-forest/50 transition ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </h3>
              {isOpen && <p className="mt-2 text-[0.95rem] leading-relaxed text-forest/70">{item.body}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function SectionTitle({ id, children, sub }) {
  return (
    <header>
      <h2 id={id} className="scroll-mt-28 font-display font-semibold text-forest type-sub">{children}</h2>
      {sub && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest/60">{sub}</p>}
    </header>
  )
}

/** Full-screen photo viewer. */
function Lightbox({ photos, index, setIndex, alt }) {
  const closeRef = useRef(null)
  const open = index !== null
  useEffect(() => {
    if (!open) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') setIndex(null)
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % photos.length)
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + photos.length) % photos.length)
    }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [open, photos.length, setIndex])
  if (!open) return null
  const btn = 'grid h-11 w-11 place-items-center rounded-full border border-white/40 bg-forest-dark/60 text-white backdrop-blur transition hover:bg-sun hover:text-forest-dark'
  return (
    <div role="dialog" aria-modal="true" aria-label="Room photos" className="fixed inset-0 z-[60] flex flex-col bg-forest-dark/95 p-4 sm:p-8" onClick={() => setIndex(null)}>
      <div className="flex items-center justify-between text-sm text-white/80" onClick={(e) => e.stopPropagation()}>
        <span>{index + 1} / {photos.length}</span>
        <button ref={closeRef} type="button" aria-label="Close photos" onClick={() => setIndex(null)} className={btn}><X className="h-5 w-5" /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center py-4" onClick={(e) => e.stopPropagation()}>
        <img src={backendMediaUrl(photos[index])} alt={`${alt} (photo ${index + 1})`} className="max-h-full max-w-full object-contain" />
        <button type="button" aria-label="Previous photo" onClick={() => setIndex((index - 1 + photos.length) % photos.length)} className={`${btn} absolute left-0 top-1/2 -translate-y-1/2`}><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" aria-label="Next photo" onClick={() => setIndex((index + 1) % photos.length)} className={`${btn} absolute right-0 top-1/2 -translate-y-1/2`}><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className="no-scrollbar flex justify-center gap-2 overflow-x-auto" onClick={(e) => e.stopPropagation()}>
        {photos.map((src, i) => (
          <button key={src} type="button" aria-label={`Show photo ${i + 1}`} onClick={() => setIndex(i)} className={`h-14 w-20 shrink-0 overflow-hidden border-2 transition ${i === index ? 'border-sun' : 'border-transparent opacity-60 hover:opacity-100'}`}>
            <img src={backendMediaUrl(src)} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}

/** Renders a mosaic slot as video or image depending on its type / file extension. */
const isVideoSlot = (slot) => !!slot?.src && (slot.type === 'video' || (slot.type !== 'image' && /\.(mp4|webm|mov)(\?|$)/i.test(slot.src)))
function SlotMedia({ slot, poster, alt = '', className }) {
  if (isVideoSlot(slot)) {
    return <video src={backendMediaUrl(slot.src)} poster={backendMediaUrl(slot.poster || poster)} autoPlay loop muted playsInline className={className} />
  }
  return <img src={backendMediaUrl(slot.src)} alt={slot.alt || alt} loading="lazy" className={className} />
}

export default function RoomDetailPage({ room: initialRoom }) {
  const backend = useBackendData()
  const allRooms = useMemo(() => (backend?.stays?.rooms?.length ? backend.stays.rooms : rooms).map(normalizeRoomDetails), [backend?.stays?.rooms])
  const room = allRooms.find((item) => item.id === initialRoom.id) ?? initialRoom
  const currentSite = backend?.site ?? site
  const currentReviews = backend?.home?.reviews?.length ? backend.home.reviews : reviews
  const currentFaqs = backend?.faq?.faqs?.length ? backend.faq.faqs : faqs
  const currentGallery = backend?.home?.gallery?.length ? backend.home.gallery : siteGallery
  const currentPlans = backend?.stays?.plans?.length ? backend.stays.plans : plans
  const mapAdd = backend?.stays?.MAP_ADD ?? MAP_ADD
  const cfg = backend?.stays?.roomDetailSettings ?? {}
  const fill = (text, vars = {}) => String(text ?? '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m))
  const iconMap = { KeyRound, BedDouble, Utensils, Mountain, DoorOpen, Users, Building2, Eye, Clock, Sparkles, Wifi, Bath, Coffee, Wine, MapPin, ShieldCheck, CalendarDays, Sun, Star, Heart }
  const currentWhatsApp = (message) => backendWhatsAppLink(currentSite, message) ?? waLink(message)
  const getBuildingLabel = (stay) =>
    stay.building === 'both'
      ? 'Both buildings'
      : (backend?.stays?.buildings?.find((item) => item.id === stay.building)?.name ?? buildingLabel(stay))
  const [guestTypes, setGuestTypes] = useState(() => normalizeGuestTypes({ adults: room.defaultGuests }, room.minGuests, room.maxGuests))
  const guests = guestTotal(guestTypes)
  const [plan, setPlan] = useState('BB')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [panelVisible, setPanelVisible] = useState(true)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState('booking') // booking | enquiry (sidebar card)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [photo, setPhoto] = useState(null) // lightbox index
  const [expandedPlan, setExpandedPlan] = useState(null)
  const [esewaOpen, setEsewaOpen] = useState(false)
  const [paddleOpen, setPaddleOpen] = useState(false)
  const [enquiry, setEnquiry] = useState({ name: '', phone: '', message: '' })
  const panelRef = useRef(null)
  const setDates = (inDate, outDate) => { setCheckIn(inDate); setCheckOut(outDate) }
  const blockedNights = backend?.stays?.blockedNights
  const blocked = useMemo(() => blockedSetFor(room, blockedNights, allRooms), [room, blockedNights, allRooms])

  // Pick up what the guest chose on the rooms list (?guests=&plan=&in=&out=)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const types = guestTypesFromQuery(q, room.minGuests, room.maxGuests)
    if (types) setGuestTypes(types)
    if (q.get('plan') === 'MAP') setPlan('MAP')
    const i = q.get('in'), o = q.get('out')
    if (parseISO(i) && parseISO(o) && i >= todayISO() && o > i && !rangeBlocked(blocked, i, o)) setDates(i, o)
    setSaved(isStayWishlisted(room.id))
    setReady(true)

    fetchWishlistFromBackend().then((slugs) => {
      if (Array.isArray(slugs)) setSaved(slugs.includes(room.id))
    })

    const onWishlistChange = () => setSaved(isStayWishlisted(room.id))
    window.addEventListener(WISHLIST_EVENT, onWishlistChange)
    window.addEventListener('storage', onWishlistChange)
    return () => {
      window.removeEventListener(WISHLIST_EVENT, onWishlistChange)
      window.removeEventListener('storage', onWishlistChange)
    }
  }, [room, blocked])

  // Keep the address bar shareable
  useEffect(() => {
    if (!ready) return
    const query = stayQuery({ guests, guestTypes, plan, checkIn, checkOut })
    window.history.replaceState(null, '', `${window.location.pathname}${query}`)
  }, [ready, guests, guestTypes, plan, checkIn, checkOut, room])

  // The mobile booking bar only shows while the full booking panel is off screen
  useEffect(() => {
    const el = panelRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([entry]) => setPanelVisible(entry.isIntersecting), { threshold: 0.05 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [tab])

  const toggleSaved = async () => {
    const next = await toggleStayWishlist(room.id)
    setSaved(next)
  }
  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: room.name, url })
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) }
    } catch { /* cancelled */ }
  }
  const goToBooking = () => {
    setTab('booking')
    setCalendarOpen(true)
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  // Room photos first, topped up with villa photos so the mosaic always has five tiles
  const photos = useMemo(() => {
    const notVideo = (s) => s && !/\.(mp4|webm|mov)(\?|$)/i.test(s)
    const own = [...new Set([room.image, ...(room.gallery ?? [])].filter(notVideo))]
    const list = [...new Set([...own, ...currentGallery.map((g) => g.src).filter(notVideo)])]
    return list.slice(0, Math.max(5, own.length))
  }, [room, currentGallery])

  // 4-slot mosaic: admin-set slots win, otherwise fall back to room photos
  const slots = {
    left: room.grid?.left ?? { type: 'video', src: room.video || '/videos/stock-hero.mp4' },
    top: room.grid?.top ?? { type: 'image', src: photos[0] },
    bottom: room.grid?.bottom ?? { type: 'image', src: photos[1] || photos[0] },
    right: room.grid?.right ?? { type: 'auto', src: room.sideVideo || photos[2] || photos[0] },
  }

  // "Show all N photos": always the real count, even if the saved label has a fixed number in it
  const photosLabelRaw = cfg.showAllPhotosLabel || 'Show all {count} photos'
  const photosLabel = photosLabelRaw.includes('{count}')
    ? fill(photosLabelRaw, { count: photos.length })
    : photosLabelRaw.replace(/\d+/, String(photos.length))

  const includes = (room.includes ?? []).map((id) => allRooms.find((item) => item.id === id)).filter(Boolean)
  const table = useMemo(() => rateTable(room, 'BB', mapAdd), [room, mapAdd])
  const similar = useMemo(() => {
    const picked = (room.relatedStays ?? []).map((id) => allRooms.find((item) => item.id === id)).filter(Boolean)
    if (picked.length) return picked.slice(0, 3)
    const others = allRooms.filter((item) => item.id !== room.id && item.catalog)
    return [...others.filter((item) => item.building === room.building), ...others.filter((item) => item.building !== room.building)].slice(0, 3)
  }, [room, allRooms])
  const askOnly = table.every((row) => row.bb.kind === 'ask')
  const nights = nightsBetween(checkIn, checkOut)
  const quote = nights > 0 && !room.whatsappOnly ? stayQuote(room, guests, plan, nights, mapAdd) : null
  const barPrice = describePrice(room, guests, plan, mapAdd)
  const fromPrice = describePrice(room, null, 'BB', mapAdd)
  const barReady = room.whatsappOnly || nights > 0

  const vars = {
    room_name: room.name, bhk: room.bhk, bed: room.bed, best_for: room.bestFor ?? '', map_add: mapAdd,
    view_clause: room.viewText ? `, with ${room.viewText.toLowerCase()}` : '',
    location_note: currentSite.locationNote, road_name: currentSite.address.split(',')[0],
  }
  const facts = room.customFacts?.length
    ? room.customFacts.map((f) => ({ icon: lucideByName(f.icon, Sparkles), title: f.title, text: f.text }))
    : [
      { icon: Users, title: 'Capacity', text: room.capacity },
      { icon: BedDouble, title: 'Bed', text: room.bed },
      { icon: Building2, title: 'Building', text: getBuildingLabel(room) },
      { icon: Eye, title: 'View', text: room.viewText || cfg.defaultViewText || 'Hilltop and garden' },
      { icon: Clock, title: 'Check-in / out', text: room.checkInOutText || cfg.checkInOutText || '2 PM / 10 AM' },
      { icon: Utensils, title: 'Meals', text: 'Breakfast every morning, one plate per guest' },
    ]

  const defaultSteps = [
    { icon: 'KeyRound', title: 'Arrive and check in', body: 'Check-in is from 2 PM. {location_note} on {road_name}, an easy taxi, car or scooter ride. The team meets you at the pyramid and shows you to {room_name}.' },
    { icon: 'BedDouble', title: 'Settle into your room', body: '{bhk}. {bed}{view_clause}. {best_for}' },
    { icon: 'Utensils', title: 'Eat and drink', body: 'Breakfast is included on the BB plan. Lunch and dinner are at the pyramid restro and bottle bar, or add the meal plan for NPR {map_add} per person per night.' },
    { icon: 'Mountain', title: 'Enjoy the hilltop', body: 'You are up in the hills above Pokhara, so mornings start quiet and clear. Take the views in, then head down to Lakeside whenever you like.' },
    { icon: 'DoorOpen', title: 'Check out', body: 'Check-out is by 10 AM. Need a later departure? Ask on WhatsApp and the team will help where they can.' },
  ]
  const stepSource = room.itinerarySteps?.length ? room.itinerarySteps : (cfg.itinerarySteps?.length ? cfg.itinerarySteps : defaultSteps)
  const steps = stepSource.map((s) => ({ icon: lucideByName(s.icon, Sparkles), title: fill(s.title, vars), body: fill(s.body, vars) }))

  const included = roomFeatureList(room.includedItems?.length
    ? room.includedItems
    : [...room.features, ...(cfg.includedExtras?.length ? cfg.includedExtras : ['Check-in from 2 PM, check-out by 10 AM'])])
  const excluded = room.excludedItems?.length ? room.excludedItems : (cfg.excludedItems?.length ? cfg.excludedItems : [
    'Lunch and dinner on the Bed & Breakfast plan',
    'Drinks and orders at the restro and bottle bar',
    'Transport to and from Lakeside or the airport',
    'Extra guests beyond the number in the rate',
    'Personal expenses and tips',
  ])
  const stayRules = (room.stayRules?.length ? room.stayRules : (cfg.stayRules?.length ? cfg.stayRules : ['No smoking, parties or events.', 'Check-in from 2 PM, check-out by 10 AM.'])).filter((rule) => !isCancellationClaim(rule))
  const whenToVisitText = room.whenToVisit || cfg.whenToVisit || 'Sept–Nov and Mar–May bring the clearest mountain views from the hilltop.'
  const roomFaqs = currentFaqs.filter((item) => !isCancellationClaim(item.q + ' ' + item.a)).slice(0, 6).map((item) => ({ title: item.q, body: item.a }))
  const reviewCount = currentSite.reviewCountLabel || '379+'

  const sendEnquiry = (event) => {
    event.preventDefault()
    recordBookingInBackend({
      room,
      guests,
      plan,
      checkIn,
      checkOut,
      guestName: enquiry.name.trim(),
      guestPhone: enquiry.phone.trim(),
      notes: enquiry.message.trim(),
    })
    const lines = [`Hello G'Host Villa! I have a question about ${room.name}.`]
    lines.push(`Guests: ${guestTypesSummary(guestTypes)}.`)
    if (enquiry.message.trim()) lines.push(enquiry.message.trim())
    if (enquiry.name.trim()) lines.push(`Name: ${enquiry.name.trim()}`)
    if (enquiry.phone.trim()) lines.push(`Phone: ${enquiry.phone.trim()}`)
    window.open(currentWhatsApp(lines.join('\n')), '_blank', 'noopener,noreferrer')
  }
  const field = 'mt-1.5 w-full border border-forest/20 bg-white px-3 py-2.5 text-sm text-forest outline-none placeholder:text-forest/40 focus:border-forest'

  return (
    <div className="bg-white pb-40 md:pb-28 lg:pb-16">
      {/* 1 · Title row */}
      <header className="wrap pt-24 md:pt-32">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/rooms"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-forest/65 transition hover:text-forest"
          >
            ← All rooms
          </Link>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sun-text">
            {room.eyebrow || getBuildingLabel(room).toUpperCase()}
          </span>
        </div>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-6">
          <div className="max-w-2xl">
            <h1 className="font-display font-semibold text-forest type-page">{room.name}</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-forest/75 sm:mt-3 sm:text-base">{room.intro || room.blurb}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-forest/70 sm:text-sm">
              <span className="inline-flex items-center gap-1.5"><Stars n={5} className="h-4 w-4" /><strong className="font-semibold text-forest">4.5</strong> · <a href="#reviews" className="underline decoration-forest/30 underline-offset-4 hover:decoration-sun">{reviewCount} reviews</a></span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-sun-text" aria-hidden="true" />{room.locationLabel || cfg.locationLabel || 'Sarangkot, Pokhara'}</span>
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-3 rounded-2xl border border-forest/15 bg-white px-4 py-3 text-left sm:block sm:px-5 sm:py-3.5 sm:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-forest/55">
              {barPrice.label || 'Rate'}
            </p>
            <p className="font-display text-xl font-semibold tabular-nums text-forest sm:mt-1 sm:text-2xl">
              {room.whatsappOnly || barPrice.main === 'Price on WhatsApp'
                ? 'Ask for price'
                : `${barPrice.main} / night`}
            </p>
            {barPrice.perPerson && !room.whatsappOnly && (
              <p className="mt-0.5 text-xs font-semibold text-sun-text">
                {barPrice.perPerson} · {guests} {guests === 1 ? 'guest' : 'guests'}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* 2 · Media mosaic: 1 large video on left + 2 stacked images in middle + 1 tall vertical video/image on right */}
      <section aria-label="Room photos and video" className="wrap mt-4 sm:mt-5">
        <div className="relative grid h-[15rem] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-2xl sm:h-[22rem] lg:h-[26rem]">
          {/* Left: Wide primary video slot (col-span-2 row-span-2) */}
          <button
            type="button"
            onClick={() => setPhoto(0)}
            aria-label={`Open ${room.name} gallery`}
            className="group relative col-span-4 row-span-2 overflow-hidden bg-forest-dark md:col-span-2"
          >
            <SlotMedia
              slot={slots.left}
              poster={photos[0]}
              alt={room.alt || room.name}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
            />
            <span className="absolute inset-0 bg-forest-dark/0 transition group-hover:bg-forest-dark/15" />
          </button>

          {/* Middle Top: Image 1 */}
          <button
            type="button"
            onClick={() => setPhoto(0)}
            aria-label={`Open photo 1 of ${photos.length}`}
            className="group relative hidden overflow-hidden bg-white md:col-start-3 md:row-start-1 md:block"
          >
            <SlotMedia
              slot={slots.top}
              alt={room.alt || room.name}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
            <span className="absolute inset-0 bg-forest-dark/0 transition group-hover:bg-forest-dark/15" />
          </button>

          {/* Middle Bottom: Image 2 */}
          <button
            type="button"
            onClick={() => setPhoto(1 % photos.length)}
            aria-label={`Open photo 2 of ${photos.length}`}
            className="group relative hidden overflow-hidden bg-white md:col-start-3 md:row-start-2 md:block"
          >
            <SlotMedia
              slot={slots.bottom}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
            <span className="absolute inset-0 bg-forest-dark/0 transition group-hover:bg-forest-dark/15" />
          </button>

          {/* Right: Tall vertical video / image slot (col-start-4 row-span-2) */}
          <button
            type="button"
            onClick={() => setPhoto(2 % photos.length)}
            aria-label={`Open photo 3 of ${photos.length}`}
            className="group relative hidden overflow-hidden bg-forest-dark md:col-start-4 md:row-span-2 md:row-start-1 md:block"
          >
            <SlotMedia
              slot={slots.right}
              poster={photos[0]}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
            <span className="absolute inset-0 bg-forest-dark/0 transition group-hover:bg-forest-dark/15" />
          </button>

          {room.badge && <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-forest">{room.badge}</span>}
          <button type="button" onClick={() => setPhoto(0)} className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-forest shadow-soft transition hover:bg-white sm:gap-2 sm:px-4 sm:py-2 sm:text-sm">
            <Images className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />{photosLabel}
          </button>
        </div>

        {/* Mobile photo thumbnail strip so mobile users can tap through photos easily */}
        {photos.length > 1 && (
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto md:hidden">
            {photos.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setPhoto(i)}
                aria-label={`Open photo ${i + 1} of ${photos.length}`}
                className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-forest/15 bg-forest-dark"
              >
                <img src={backendMediaUrl(src)} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center justify-end gap-2 text-xs font-semibold text-forest sm:text-sm">
          <button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-white px-3.5 py-1.5 shadow-sm transition hover:border-forest/35 sm:px-4"><Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />{copied ? 'Link copied' : 'Share'}</button>
          <button type="button" onClick={toggleSaved} aria-pressed={saved} className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-white px-3.5 py-1.5 shadow-sm transition hover:border-forest/35 sm:px-4"><Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${saved ? 'fill-sun text-sun-text' : ''}`} aria-hidden="true" />{saved ? 'Saved' : 'Save'}</button>
        </div>
      </section>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-8 py-8 sm:gap-10 sm:py-10 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-14">
        {/* Sidebar: first on phones, floating sticky beside the details on desktop */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:order-2 lg:self-start">
          <div className="rounded-2xl border border-forest/15 bg-white p-4 shadow-[0_18px_45px_rgba(35,70,53,0.08)] sm:p-4">
            {tab === 'booking' ? (
              <BookingPanel
                room={room}
                guests={guests}
                guestTypes={guestTypes}
                setGuestTypes={setGuestTypes}
                plan={plan}
                setPlan={setPlan}
                checkIn={checkIn}
                checkOut={checkOut}
                setDates={setDates}
                panelRef={panelRef}
                calendarOpen={calendarOpen}
                setCalendarOpen={setCalendarOpen}
                onEnquire={() => setTab('enquiry')}
              />
            ) : (
              <form onSubmit={sendEnquiry} className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-forest/10 pb-3">
                  <p className="font-display text-lg font-semibold text-forest">Enquire about {room.name}</p>
                  <button
                    type="button"
                    onClick={() => setTab('booking')}
                    className="text-xs font-semibold text-forest/70 underline underline-offset-4 hover:text-forest"
                  >
                    Back
                  </button>
                </div>
                <label className="block text-xs font-bold uppercase tracking-[0.12em] text-forest/55">Your name
                  <input value={enquiry.name} onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })} autoComplete="name" className={`${field} rounded-lg normal-case tracking-normal`} placeholder="Full name" /></label>
                <label className="block text-xs font-bold uppercase tracking-[0.12em] text-forest/55">Phone or WhatsApp
                  <input value={enquiry.phone} onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })} autoComplete="tel" inputMode="tel" className={`${field} rounded-lg normal-case tracking-normal`} placeholder="+977…" /></label>
                <label className="block text-xs font-bold uppercase tracking-[0.12em] text-forest/55">Message
                  <textarea rows={3} value={enquiry.message} onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })} className={`${field} rounded-lg normal-case tracking-normal`} placeholder="Dates, group size, questions…" /></label>
                <button type="submit" className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-sun px-4 text-sm font-semibold text-white transition hover:bg-sun-dark"><Send className="h-4 w-4" aria-hidden="true" />Send on WhatsApp</button>
              </form>
            )}
          </div>
        </aside>

        {/* Main column */}
        <div className="space-y-12 lg:order-1">
          {/* 3 · Intro + key facts */}
          <section aria-labelledby="overview">
            <h2 id="overview" className="sr-only">Overview</h2>
            <p className="max-w-3xl text-lg leading-relaxed text-forest/80">{room.blurb}</p>
            <dl className="mt-8 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              {facts.map(({ icon: Ico, title, text }) => (
                <div key={title} className="flex items-start gap-3.5">
                  <Ico className="mt-0.5 h-6 w-6 shrink-0 text-sun-text" strokeWidth={1.6} aria-hidden="true" />
                  <div className="min-w-0"><dt className="text-sm font-semibold text-forest">{title}</dt><dd className="mt-0.5 text-sm leading-snug text-forest/65">{text}</dd></div>
                </div>
              ))}
            </dl>
          </section>

          {/* 4 · Plan options (pick one, syncs with the booking form) */}
          <section aria-labelledby="options">
            <SectionTitle id="options" sub={room.whatsappOnly ? undefined : fill(cfg.optionsSubtitle || 'Prices shown for {guests} per night. Change the group size in the booking form.', { guests: `${guests} ${guests === 1 ? 'guest' : 'guests'}` })}>
              {fill(cfg.optionsTitle || 'Choose from {count} available options', { count: currentPlans.length })}
            </SectionTitle>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {currentPlans.map((p) => {
                const price = describePrice(room, guests, p.id, mapAdd)
                const planQuote = nights > 0 && !room.whatsappOnly ? stayQuote(room, guests, p.id, nights, mapAdd) : null
                const selected = plan === p.id
                const isExpanded = expandedPlan === p.id
                const optionBullets = [
                  `${room.name} · ${getBuildingLabel(room)}`,
                  ...roomInclusions,
                  ...(p.id === 'MAP' ? ['Lunch or dinner included every day'] : []),
                ]
                const dateLabel = checkIn && checkOut
                  ? `${fmtDate(checkIn, { day: 'numeric', month: 'short' })} – ${fmtDate(checkOut, { day: 'numeric', month: 'short' })}`
                  : null

                return (
                  <div
                    key={p.id}
                    className={`flex flex-col rounded-xl border-2 bg-white p-5 transition ${
                      selected
                        ? 'border-sun shadow-[0_10px_28px_rgba(47,74,58,0.1)]'
                        : 'border-forest/15 hover:border-forest/35'
                    }`}
                  >
                    {/* Header + radio circle */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-semibold leading-snug text-forest">{p.short} · {p.label}</h3>
                        <p className="mt-0.5 text-xs text-forest/60">
                          {p.note}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPlan(p.id)}
                        aria-label={`Select ${p.label}`}
                        aria-pressed={selected}
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition ${
                          selected
                            ? 'bg-sun text-white'
                            : 'border-2 border-forest/25 bg-transparent hover:border-forest/50'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />}
                      </button>
                    </div>

                    {/* Checkmark inclusions */}
                    <ul className="mt-4 space-y-2 text-sm text-forest/80">
                      {optionBullets.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 leading-snug">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Read more */}
                    <button
                      type="button"
                      onClick={() => setExpandedPlan(isExpanded ? null : p.id)}
                      aria-expanded={isExpanded}
                      className="mt-3 self-start text-xs font-semibold text-forest underline decoration-forest/40 underline-offset-4 transition hover:decoration-sun"
                    >
                      {isExpanded ? 'Show less' : 'Read more'}
                    </button>
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 0.61, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mt-2.5 rounded-xl bg-white/70 p-3 text-xs leading-relaxed text-forest/75">
                            {(p.id === 'MAP'
                              ? `Includes one breakfast plate per guest every morning plus your choice of lunch or dinner at the pyramid restro (meal supplement ${formatNpr(mapAddFor(room, guests, mapAdd))} per night for ${guests} guests). Check-in from 2 PM, check-out by 10 AM.`
                              : 'Includes one breakfast plate per guest every morning. Lunch, dinner and bar orders can be added anytime at the pyramid restro. Check-in from 2 PM, check-out by 10 AM.')}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Bottom summary + CTA */}
                    <div className="mt-auto pt-5">
                      <div className="border-t border-forest/10 pt-4">
                      <p className="text-xs font-semibold text-forest/55">Selected date</p>
                      {dateLabel ? (
                        <button
                          type="button"
                          onClick={goToBooking}
                          className="mt-0.5 text-sm font-semibold text-forest underline decoration-sun/70 underline-offset-4 hover:decoration-sun"
                        >
                          {dateLabel} · {nights} {nights === 1 ? 'night' : 'nights'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={goToBooking}
                          className="mt-0.5 text-sm font-medium text-forest/75 hover:text-forest hover:underline"
                        >
                          Choose a date
                        </button>
                      )}

                      <div className="mt-3.5">
                        <p className="font-display text-2xl font-bold leading-none tracking-tight text-forest">
                          {planQuote
                            ? (planQuote.kind === 'range'
                              ? `${formatNpr(planQuote.min)} – ${planQuote.max.toLocaleString('en-US')}`
                              : formatNpr(planQuote.total))
                            : price.main}
                        </p>
                        <p className="mt-1.5 text-xs text-forest/60">
                          {planQuote
                            ? `${guests} ${guests === 1 ? 'Guest' : 'Guests'} × ${nights} ${nights === 1 ? 'night' : 'nights'}`
                            : `${guests} ${guests === 1 ? 'Guest' : 'Guests'} · ${price.note}`}
                        </p>
                        <p className="mt-0.5 text-[0.7rem] text-forest/50">
                          {room.whatsappOnly ? 'Confirmed directly on WhatsApp' : 'No payment now · confirmed on WhatsApp'}
                        </p>
                      </div>

                      {selected ? (
                        !room.whatsappOnly && nights > 0 ? (
                          <div className="mt-4 space-y-2">
                            <button
                              type="button"
                              onClick={() => setEsewaOpen(true)}
                              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#60BB46] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#52a43b]"
                            >
                              <Wallet className="h-4 w-4" aria-hidden="true" />
                              <span>Pay with eSewa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPaddleOpen(true)}
                              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#0e141b] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#1e293b]"
                            >
                              <CreditCard className="h-4 w-4 text-[#ffdd00]" aria-hidden="true" />
                              <span>Pay with Paddle</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={goToBooking}
                            className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-sun px-4 text-sm font-semibold text-white transition hover:bg-sun-dark"
                          >
                            Pick a date to continue
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPlan(p.id)}
                          className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-forest px-4 text-sm font-semibold text-cream transition hover:bg-forest-dark"
                        >
                          Select
                        </button>
                      )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* 5 · Highlights */}
          <section aria-labelledby="highlights">
            <SectionTitle id="highlights">{cfg.highlightsTitle || 'Highlights'}</SectionTitle>
            <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {room.features.map((feature) => {
                const { Icon: Ico, text } = parseFeatureLine(feature)
                return <li key={feature} className="flex items-start gap-3 text-[0.95rem] leading-snug text-forest/80"><Ico className="mt-0.5 h-5 w-5 shrink-0 text-sun-text" aria-hidden="true" />{text}</li>
              })}
            </ul>
          </section>

          {/* 6 · Your stay (the itinerary) */}
          <section aria-labelledby="your-stay">
            <SectionTitle id="your-stay" sub={cfg.itinerarySubtitle || 'From the moment you arrive to the morning you leave.'}>{cfg.itineraryTitle || 'Your stay'}</SectionTitle>
            <div className="mt-6"><Timeline items={steps} /></div>
          </section>

          {/* 7 · Rates */}
          <section aria-labelledby="rates">
            <SectionTitle id="rates" sub={askOnly ? undefined : fill(cfg.ratesSubtitle || 'Rates are per night. Compare BB and MAP totals for your guest count below. Final price is confirmed when you book.', { map_add: mapAdd })}>{cfg.ratesTitle || 'Rates by group size'}</SectionTitle>
            {askOnly ? (
              <p className="mt-5 max-w-2xl leading-relaxed text-forest/70">{cfg.ratesAskOnlyText || 'Bigger groups are booked directly. Send us your dates and group size on WhatsApp and the team will confirm the price.'}</p>
            ) : (
              <div className="mt-5 overflow-x-auto rounded-2xl border border-forest/15">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-white text-[0.65rem] font-bold uppercase tracking-[0.12em] text-forest/60 sm:text-xs">
                    <tr><th className="px-3.5 py-3 sm:px-5 sm:py-3.5">Guests</th><th className="px-3.5 py-3 sm:px-5 sm:py-3.5">Bed &amp; Breakfast</th><th className="px-3.5 py-3 sm:px-5 sm:py-3.5">With meal plan</th></tr>
                  </thead>
                  <tbody>
                    {table.map((row) => (
                      <tr key={row.guests} className={`border-t border-forest/10 ${row.guests === guests ? 'bg-sun/15' : ''}`}>
                        <td className="px-3.5 py-3 font-semibold text-forest sm:px-5 sm:py-3.5">{row.guests}</td>
                        <td className="px-3.5 py-3 text-forest/80 sm:px-5 sm:py-3.5">{cellText(row.bb)}</td>
                        <td className="px-3.5 py-3 text-forest/80 sm:px-5 sm:py-3.5">{cellText(row.map)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 8 · Included / Excluded side by side */}
          <section aria-labelledby="included">
            <SectionTitle id="included">{cfg.includedTitle || 'What’s included'}</SectionTitle>
            <div className="mt-5 grid gap-8 md:grid-cols-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-leaf">{cfg.includedHeading || 'Included'}</h3>
                <ul className="mt-3 space-y-2.5">
                  {included.map((item) => <li key={item} className="flex gap-2.5 text-[0.95rem] leading-snug text-forest/80"><Check className="mt-0.5 h-5 w-5 shrink-0 text-leaf" aria-hidden="true" />{item}</li>)}
                </ul>
              </div>
              <div>
                <h3 id="excluded" className="text-xs font-bold uppercase tracking-[0.14em] text-meat">{cfg.excludedHeading || 'Not included'}</h3>
                <ul className="mt-3 space-y-2.5">
                  {excluded.map((item) => <li key={item} className="flex gap-2.5 text-[0.95rem] leading-snug text-forest/80"><X className="mt-0.5 h-5 w-5 shrink-0 text-meat" aria-hidden="true" />{item}</li>)}
                </ul>
              </div>
            </div>
            {includes.length > 0 && (
              <>
                <h3 className="mt-8 text-sm font-bold text-forest">{cfg.combinesHeading || 'This stay combines'}</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {includes.map((item) => (
                    <Link key={item.id} href={`/rooms/${item.id}`} className="group flex gap-4 rounded-2xl border border-forest/15 bg-white p-3 transition hover:border-forest/40">
                      <img src={backendMediaUrl(item.image)} alt={item.alt} loading="lazy" className="h-20 w-24 shrink-0 rounded-xl object-cover" />
                      <span className="min-w-0 self-center"><span className="block font-display text-lg leading-tight text-forest">{item.name}</span><span className="mt-1 block text-xs text-forest/60">{getBuildingLabel(item)}</span></span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </section>

          <p className="rounded-xl bg-sun/10 p-5 text-sm leading-relaxed text-forest"><strong>Groups above 13:</strong> shared rooms with hall floor beds/mattresses. Breakfast is included every morning, one plate per guest. Ask the host to confirm the layout and price.</p>

          {/* 9 · Good to know */}
          <section aria-labelledby="good-to-know">
            <SectionTitle id="good-to-know">{cfg.goodToKnowTitle || 'Good to know'}</SectionTitle>
            <div className="mt-5 grid gap-px overflow-hidden rounded-2xl border border-forest/15 bg-forest/15 md:grid-cols-3">
              <div className="bg-white p-5"><h3 className="flex items-center gap-2 font-semibold text-forest"><ShieldCheck className="h-5 w-5 text-sun-text" aria-hidden="true" />{cfg.stayRulesHeading || 'Stay rules'}</h3><ul className="mt-2 space-y-1 text-sm leading-relaxed text-forest/70">{stayRules.map((rule) => <li key={rule}>{rule}</li>)}</ul></div>
              <div className="bg-white p-5"><h3 className="flex items-center gap-2 font-semibold text-forest"><Coffee className="h-5 w-5 text-sun-text" aria-hidden="true" />Breakfast included</h3><p className="mt-2 text-sm leading-relaxed text-forest/70">One breakfast plate per guest every morning. Attached bathroom with geyser hot water and free Wi-Fi.</p></div>
              <div className="bg-white p-5"><h3 className="flex items-center gap-2 font-semibold text-forest"><Sun className="h-5 w-5 text-sun-text" aria-hidden="true" />{cfg.whenToVisitHeading || 'When to visit'}</h3><p className="mt-2 text-sm leading-relaxed text-forest/70">{whenToVisitText}</p></div>
            </div>
          </section>

          {/* 10 · FAQs */}
          <section aria-labelledby="faqs">
            <SectionTitle id="faqs">{cfg.faqTitle || 'Frequently asked questions'}</SectionTitle>
            <div className="mt-4"><Accordion items={roomFaqs} /></div>
          </section>
        </div>
      </div>

      {/* 11 · Reviews: summary on the left, list on the right */}
      <section aria-labelledby="reviews" className="border-t border-forest/10">
        <div className="wrap grid gap-10 py-14 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-14">
          <div>
            <h2 id="reviews" className="scroll-mt-28 font-display font-semibold text-forest type-sub">{cfg.reviewsTitle || 'Guest reviews'}</h2>
            <p className="mt-4 font-display text-4xl font-semibold leading-none text-forest md:text-5xl">{currentSite.reviewRating ?? 4.5}<span className="text-xl text-forest/45">/5</span></p>
            <div className="mt-3"><Stars n={5} className="h-5 w-5" /></div>
            <p className="mt-2 text-sm text-forest/60">Based on {reviewCount} Google reviews</p>
            <a href={currentSite.social.tripadvisor} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline decoration-sun decoration-2 underline-offset-4"><Star className="h-4 w-4" aria-hidden="true" />Write a review</a>
          </div>
          <ul className="divide-y divide-forest/10">
            {currentReviews.map((r) => (
              <li key={r.name} className="py-5 first:pt-0">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-forest/60"><User className="h-5 w-5" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight text-forest">{r.name}</p>
                    <p className="text-xs text-forest/55">{r.country} · {r.source}</p>
                  </div>
                  <Stars n={r.rating} className="h-4 w-4" />
                </div>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-forest/75">{r.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 12 · Other rooms */}
      <section aria-labelledby="similar" className="border-t border-forest/10 bg-white py-14">
        <div className="wrap">
          <div className="flex items-end justify-between gap-4">
            <Reveal><h2 id="similar" className="font-display font-semibold text-forest type-sub">{cfg.relatedTitle || 'Other rooms'}</h2></Reveal>
            <Link href="/rooms" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline decoration-sun decoration-2 underline-offset-4">{cfg.relatedAllRoomsLabel || 'All rooms'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => (
              <RoomCard
                key={item.id}
                room={item}
                buildingName={getBuildingLabel(item).toUpperCase()}
              />
            ))}
          </div>
        </div>
      </section>

      <CtaBanner />

      <Lightbox photos={photos} index={photo} setIndex={setPhoto} alt={room.alt} />

      {/* Phone booking bar: appears when the full panel has scrolled away */}
      <div className={`fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 border-t border-forest/15 bg-white/95 px-4 py-2.5 shadow-[0_-10px_30px_rgba(35,70,53,0.12)] backdrop-blur transition duration-300 sm:px-5 sm:py-3 md:bottom-0 lg:hidden ${panelVisible ? 'pointer-events-none translate-y-full opacity-0' : 'translate-y-0 opacity-100'}`} aria-hidden={panelVisible}>
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            {quote ? (
              <>
                <p className="truncate text-xs text-forest/60">{fmtDate(checkIn, { day: 'numeric', month: 'short' })} – {fmtDate(checkOut, { day: 'numeric', month: 'short' })}</p>
                <p className="truncate font-display text-base font-semibold leading-tight text-forest sm:text-lg">{quote.kind === 'range' ? `NPR ${quote.min.toLocaleString('en-US')}+` : `NPR ${quote.total.toLocaleString('en-US')}`} <span className="font-body text-xs font-normal text-forest/60">· {nights}n{quote.perHead ? ` (${formatNpr(quote.perHead)} / head)` : ''}</span></p>
              </>
            ) : (
              <>
                {barPrice.label && <p className="text-xs text-forest/60">{barPrice.label}{barPrice.perPerson ? ` · ${barPrice.perPerson}` : ''}</p>}
                <p className="truncate font-display text-base font-semibold leading-tight text-forest sm:text-lg">{barPrice.main}</p>
              </>
            )}
          </div>
          {!room.whatsappOnly && nights > 0 ? (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                tabIndex={panelVisible ? -1 : 0}
                onClick={() => setEsewaOpen(true)}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#60BB46] px-4 text-xs font-bold text-white sm:min-h-[48px] sm:px-5 sm:text-sm"
              >
                <Wallet className="h-4 w-4" aria-hidden="true" />
                <span>eSewa</span>
              </button>
              <button
                type="button"
                tabIndex={panelVisible ? -1 : 0}
                onClick={() => setPaddleOpen(true)}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0e141b] px-4 text-xs font-bold text-white sm:min-h-[48px] sm:px-5 sm:text-sm"
              >
                <CreditCard className="h-4 w-4 text-[#ffdd00]" aria-hidden="true" />
                <span>Paddle</span>
              </button>
            </div>
          ) : (
            <button type="button" tabIndex={panelVisible ? -1 : 0} onClick={goToBooking} className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-sun px-4 text-xs font-semibold text-white sm:min-h-[48px] sm:px-5 sm:text-sm"><CalendarDays className="h-4 w-4" aria-hidden="true" />Choose dates</button>
          )}
        </div>
      </div>

      <EsewaPaymentModal
        open={esewaOpen}
        onClose={() => setEsewaOpen(false)}
        room={room}
        guests={guests}
        plan={plan}
        checkIn={checkIn}
        checkOut={checkOut}
        nights={nights || 1}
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
        nights={nights || 1}
        amount={quote ? (quote.kind === 'range' ? quote.min : quote.total) : room.price || 3500}
      />
    </div>
  )
}
