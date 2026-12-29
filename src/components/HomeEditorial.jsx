'use client'

import { lucideByName } from '../lib/lucideByName'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, Bath, BedDouble, Car, Check, CheckCircle2, Clock, Coffee, MapPin, MessageCircle, Star, Users, Utensils, Wifi,
} from 'lucide-react'
import { faqs } from '../data/faq.js'
import { buildingLabel, describePrice, rooms } from '../data/rooms.js'
import { reviews } from '../data/reviews.js'
import { directionsLink, mapEmbed, site, stats, waLink } from '../data/site.js'
import { gallery } from '../data/gallery.js'
import CtaBanner from './CtaBanner.jsx'
import FlightStory from './FlightStory.jsx'
import { Answers, ClipPanel, PhotoViewer, ReviewSlide, RiseHeading, RoundButton, ViewTabs } from './HomeMotion.jsx'
import KineticNumber from './KineticNumber.jsx'
import { Drift, HillGround, PopIn, WindowDrift } from './Parallax.jsx'
import RoomCard from './RoomCard.jsx'
import ViewCard from './ViewCard.jsx'
import { Button, Reveal, StaggerGrid, StaggerItem } from './ui.jsx'
import { backendMediaUrl, backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'

const trustBadges = [
  { name: 'Google', detail: '4.5★ · 379+ reviews', href: site.social.tripadvisor },
  { name: 'eSewa Hotels', detail: 'Verified listing', href: site.social.esewa },
  { name: 'MakeMyTrip', detail: 'Listed partner', href: site.social.makemytrip },
]

const directBenefits = [
  { icon: CheckCircle2, label: 'Best direct rate' },
  { icon: MessageCircle, label: 'Instant WhatsApp reply' },
]

const amenities = [
  { icon: Wifi, label: 'Free Wi-Fi' },
  { icon: Bath, label: 'Hot water' },
  { icon: Car, label: 'Free parking' },
  { icon: Coffee, label: 'Breakfast included' },
  { icon: Clock, label: 'Check-in 2 PM' },
  { icon: Utensils, label: 'Pyramid restro & bar' },
]

const stayIds = [
  'mountain-view-room',
  'city-view-room',
  'villa-top-floor',
  'suite',
  'pyramid-dome-house',
  'whole-villa',
]

const stayFilters = [
  { id: 'all', label: 'All stays' },
  { id: 'couples', label: 'Couples (1–4)' },
  { id: 'groups', label: 'Groups (4–8)' },
  { id: 'estate', label: 'Whole Estate (8–24)' },
]

// To show a clip on a card, add  video: '...'  with the path of a portrait (9:16) file in public/videos. The image stays as its cover.
const hilltopMoments = [
  { tag: 'Early morning', title: 'Sunrise over the hills', text: 'First light over Pokhara.', image: '/images/hero.webp' },
  { tag: 'Afternoon', title: 'Slow days in the sun', text: 'Slow afternoons in the garden.', image: '/images/garden.webp' },
  { tag: 'Golden hour', title: 'Sunset on the ridge', text: 'Golden light over the hills.', image: '/images/day-aerial.webp' },
  { tag: 'Evening & night', title: 'City lights below', text: 'Dinner above the city lights.', image: '/images/night-aerial.webp' },
  { tag: 'Across the seasons', title: 'Clouds, rain & rainbows', text: 'Changing skies and occasional rainbows.', image: '/images/day-aerial.webp' },
]
export default function HomeEditorial() {
  const backend = useBackendData()
  const editorial = backend?.home?.editorial
  const faqHref = editorial?.locationSection?.faqCtaHref || '/about#faq'
  const currentFaqHref = /^\/faq\/?(?:#|$)/.test(faqHref)
    ? `/about${faqHref.includes('#') ? faqHref.slice(faqHref.indexOf('#')) : '#faq'}`
    : faqHref
  const currentSite = backend?.site ?? site
  const currentStats = backend?.stats?.length ? backend.stats : stats
  const currentTrustBadges = backend?.trustBadges?.length ? backend.trustBadges : trustBadges
  const currentBenefits = backend?.home?.directBenefits?.length
    ? backend.home.directBenefits.map((item, index) => ({
        ...item,
        icon: lucideByName(item.icon, [CheckCircle2, MessageCircle][index] ?? CheckCircle2),
      }))
    : directBenefits
  const currentAmenities = backend?.home?.amenities?.length
    ? backend.home.amenities.map((item, index) => ({
        ...item,
        icon: lucideByName(item.icon, [Wifi, Bath, Car, Coffee, Clock, Utensils][index] ?? CheckCircle2),
      }))
    : amenities
  const currentStayFilters = backend?.home?.stayFilters?.length ? backend.home.stayFilters : stayFilters
  const currentGallery = backend?.home?.gallery?.length
    ? backend.home.gallery
    : gallery
  const currentReviews = backend?.home?.reviews?.length ? backend.home.reviews : reviews
  const currentFaqs = backend?.faq?.faqs?.length ? backend.faq.faqs : faqs
  const backendRooms = backend?.stays?.rooms
  const featuredStayIds = editorial?.stays?.featuredStayIds?.length
    ? editorial.stays.featuredStayIds
    : stayIds
  const currentWhatsApp = (message) => backendWhatsAppLink(currentSite, message) ?? waLink(message)
  const currentDirectionsLink = currentSite.directionsLink ?? directionsLink
  const currentMapEmbed = currentSite.mapEmbed ?? mapEmbed
  const [stayTab, setStayTab] = useState('all')
  const [viewRoom, setViewRoom] = useState('mountain')
  const [activeGallery, setActiveGallery] = useState(null)
  const [[reviewIndex, reviewDirection], setReview] = useState([0, 1])
  const [galleryDirection, setGalleryDirection] = useState(1)
  const galleryCloseRef = useRef(null)
  const galleryTriggerRef = useRef(null)

  const allFeaturedStays = useMemo(() => {
    const availableRooms = backendRooms?.length ? backendRooms : rooms
    return featuredStayIds.map((id) => availableRooms.find((room) => room.id === id)).filter(Boolean)
  }, [backendRooms, featuredStayIds])
  const visibleStays = useMemo(() => {
    const filter = currentStayFilters.find((item) => item.id === stayTab)
    if (filter?.roomIds?.length) return allFeaturedStays.filter((room) => filter.roomIds.includes(room.id))
    if (stayTab === 'couples') return allFeaturedStays.filter((r) => ['mountain-view-room', 'city-view-room', 'suite'].includes(r.id))
    if (stayTab === 'groups') return allFeaturedStays.filter((r) => ['pyramid-dome-house', 'villa-top-floor'].includes(r.id))
    if (stayTab === 'estate') return allFeaturedStays.filter((r) => ['villa-top-floor', 'whole-villa'].includes(r.id))
    return allFeaturedStays
  }, [allFeaturedStays, currentStayFilters, stayTab])

  const quote = currentReviews[reviewIndex] ?? currentReviews[0]
  const changeReview = (direction) =>
    setReview(([index]) => [(index + direction + currentReviews.length) % currentReviews.length, direction])

  const photos = currentGallery.slice(0, 6)
  const photoIndex = photos.findIndex((photo) => photo.src === activeGallery?.src)
  const changePhoto = (direction) => {
    setGalleryDirection(direction)
    setActiveGallery(photos[(photoIndex + direction + photos.length) % photos.length])
  }
  const changePhotoRef = useRef(changePhoto)
  changePhotoRef.current = changePhoto
  const viewerOpen = !!activeGallery

  useEffect(() => {
    if (reviewIndex >= currentReviews.length) setReview([0, 1])
  }, [currentReviews.length, reviewIndex])

  useEffect(() => {
    if (!viewerOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    galleryCloseRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setActiveGallery(null)
      if (event.key === 'ArrowRight') changePhotoRef.current(1)
      if (event.key === 'ArrowLeft') changePhotoRef.current(-1)
      if (event.key === 'Tab') {
        // Keep the focus inside the viewer.
        const buttons = [...galleryCloseRef.current.closest('[role="dialog"]').querySelectorAll('button')]
        const next = buttons.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1)
        event.preventDefault()
        buttons[(next + buttons.length) % buttons.length].focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      galleryTriggerRef.current?.focus()
    }
  }, [viewerOpen])

  return (
    <div className="bg-white">
      {/* 1 · Stats & Verified Partners Strip */}
      <section className="bg-white py-8 md:py-10">
        <div className="wrap">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            {currentStats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-3xl font-bold leading-none tracking-[-0.04em] text-black sm:text-4xl lg:text-5xl">
                  <KineticNumber value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="mt-3 text-sm font-medium text-black">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 border-t border-forest/10 pt-8 sm:flex-row sm:flex-wrap">
            {currentTrustBadges.map((badge) => (
              <a
                key={badge.name}
                href={badge.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-forest/20 bg-white px-5 py-2 text-xs text-black transition hover:-translate-y-0.5 hover:border-sun hover:bg-sun motion-reduce:transform-none"
              >
                <span className="text-sm font-bold">{badge.name}</span>
                {badge.detail && <span className="text-black/70">{badge.detail}</span>}
                <ArrowRight className="h-3.5 w-3.5 -rotate-45 transition group-hover:rotate-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 2 · Editorial Intro: Stay, dine & gather (Collage Left, Content Right) */}
      <FlightStory />

      <HillGround
      head={<>
      <section className="section-y">
        <div className="wrap grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20">
          {/* Left: Asymmetric Curvy Photo Collage + 2 Overlapping Stat Cards */}
          <Reveal>
            <div className="grid grid-cols-2 items-start gap-4 sm:gap-6">
              {/* Left sub-column: Top portrait photo with top-left stat card + Bottom landscape photo */}
              <Drift distance={26} className="space-y-4 sm:space-y-6">
                <div className="relative pl-3 pt-4 sm:pl-5 sm:pt-5">
                  <div className="overflow-hidden rounded-[24px] shadow-soft">
                    <img
                      src={backendMediaUrl(editorial?.intro?.imageMain || '/images/day-aerial.webp')}
                      alt={editorial?.intro?.imageMainAlt || 'G’Host Villa buildings on the forested ridge above Pokhara'}
                      className="h-56 w-full object-cover object-[50%_58%] sm:h-68"
                    />
                  </div>
                  <div className="absolute left-0 top-0 rounded-2xl border border-forest/10 bg-white px-5 py-3.5 text-forest shadow-[0_16px_36px_rgba(20,41,29,0.14)] sm:px-6 sm:py-4">
                    <p className="font-display text-2xl font-bold leading-none sm:text-3xl">
                      <KineticNumber
                        value={Number(editorial?.intro?.badgeNumber) || 20}
                        suffix={editorial?.intro?.badgeSuffix || 'm'}
                      />
                    </p>
                    <p className="mt-1.5 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-forest/65">
                      {editorial?.intro?.badgeLabel || 'Above Lakeside'}
                    </p>
                  </div>
                </div>

                <div className="ml-3 overflow-hidden rounded-[24px] shadow-soft sm:ml-5">
                  <img
                    src={backendMediaUrl(editorial?.intro?.imageGarden || '/images/garden.webp')}
                    alt={editorial?.intro?.imageGardenAlt || 'Garden lawns and seating at G’Host Villa'}
                    loading="lazy"
                    className="h-36 w-full object-cover sm:h-44"
                  />
                </div>
              </Drift>

              {/* Right sub-column: Tall portrait photo with bottom-center stat card */}
              <Drift distance={-34} className="relative mt-8 pb-8 sm:mt-10 sm:pb-9">
                <div className="overflow-hidden rounded-[24px] shadow-soft">
                  <img
                    src={backendMediaUrl(editorial?.intro?.imagePyramid || '/images/pyramid.webp')}
                    alt={editorial?.intro?.imagePyramidAlt || 'Crystal Pyramid Dome House and restaurant'}
                    loading="lazy"
                    className="h-80 w-full object-cover sm:h-[26rem]"
                  />
                </div>
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-2xl border border-forest/10 bg-white px-6 py-3.5 text-center text-forest shadow-[0_16px_36px_rgba(20,41,29,0.14)] sm:px-8 sm:py-4">
                  <p className="font-display text-2xl font-bold leading-none sm:text-3xl">
                    <KineticNumber value={15} />
                  </p>
                  <p className="mt-1.5 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-forest/65">
                    Guest Capacity
                  </p>
                </div>
              </Drift>
            </div>
          </Reveal>

          {/* Right: Left-Aligned Editorial Content Matching Reference Image */}
          <Reveal delay={0.08} className="max-w-lg">
            <span className="inline-flex items-center rounded-full border border-forest/30 px-4 py-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-forest">
              {editorial?.intro?.eyebrow || 'A hilltop hideaway · Pokhara'}
            </span>
            <RiseHeading className="mt-5 font-display text-forest type-section">
              {editorial?.intro?.title || 'Stay, dine & gather.'}
            </RiseHeading>
            <p className="mt-4 text-sm leading-relaxed text-forest/75 sm:text-base">
              {editorial?.intro?.paragraph1 || 'G’Host Villa brings crisp mountain air, warm rooms and easy hospitality together along the Sarangkot ridge—just 20 minutes above Lakeside Pokhara.'}
            </p>

            {/* Feature Checklist (from reference image) + Horizontally-Expanding Amenity Icons */}
            <ul className="mt-6 space-y-2.5 text-sm font-medium text-forest/85">
              {currentBenefits.map(({ label }) => (
                <li key={label} className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-forest" strokeWidth={2.4} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>

            <ul
              aria-label="Villa features"
              className="mt-6 flex flex-wrap items-center justify-start gap-2"
            >
              {currentAmenities.map(({ icon: Ico, label }) => (
                <li key={label}>
                  <button
                    type="button"
                    aria-label={label}
                    className="group inline-flex h-10 items-center rounded-full border border-forest/15 bg-white px-3 text-forest shadow-xs transition-all duration-300 hover:border-sun hover:bg-sun hover:px-3.5 hover:text-forest-dark focus-visible:border-sun focus-visible:bg-sun focus-visible:px-3.5 focus-visible:text-forest-dark focus-visible:outline-none"
                  >
                    <Ico className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-semibold opacity-0 transition-all duration-300 group-hover:ml-2 group-hover:max-w-[11rem] group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:max-w-[11rem] group-focus-visible:opacity-100">
                      {label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                variant="solid"
                className="w-full sm:w-auto"
                href={editorial?.intro?.primaryCtaHref || '/rooms'}
              >
                {editorial?.intro?.primaryCtaLabel || 'Explore rooms'}
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3 · Stay Collection */}
      <section className="section-y">
        <div className="wrap">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <Reveal>
              <p className="label">{editorial?.stays?.eyebrow || 'Stay collection'}</p>
              <RiseHeading className="mt-2 font-display text-forest type-section">
                {editorial?.stays?.title || 'Find a space that fits your plans.'}
              </RiseHeading>
            </Reveal>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={editorial?.stays?.viewAllHref || '/rooms'}
                className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-white px-4 py-2 text-xs font-bold text-sun-text transition hover:border-forest hover:text-forest"
              >
                <span>{editorial?.stays?.viewAllLabel || 'View all rooms'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 md:mt-12 lg:grid-cols-3 lg:items-center lg:gap-10">
            {allFeaturedStays.slice(0, 3).map((room, index) => (
              <PopIn key={room.id}><RoomCard room={room} featured={index === 1} /></PopIn>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · Stay, Dine & Gather Pillars + Group Buyout Card */}
      <section className="pb-44 section-pt md:pb-80">
        <div className="wrap">
          <Reveal className="head-gap">
            <p className="label">The view from G’Host Villa</p>
            <RiseHeading className="mt-2 font-display text-forest type-section">A different view at every hour.</RiseHeading>
            <p className="mt-3 text-sm leading-relaxed text-forest/60">From sunrise to city lights, every moment brings a new view.</p>
          </Reveal>

          <ViewTabs label="Choose a room view" value={viewRoom} onChange={setViewRoom}
            options={[{ id: 'mountain', label: 'Mountain View Room' }, { id: 'city', label: 'City View Room' }]} />
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-0 py-7">
            {hilltopMoments.map((moment, index) => (
              <Reveal key={moment.tag} delay={index * 0.05} className="w-[68%] shrink-0 snap-start sm:w-[38%] lg:w-auto">
                <Drift distance={index % 2 ? 26 : -10}>
                <ViewCard {...moment} href={`/rooms/${viewRoom}-view-room`} label={`${moment.title}: explore the ${viewRoom} view room`} />
                </Drift>
              </Reveal>
            ))}
          </div>
          <Link href={`/rooms/${viewRoom}-view-room`} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-forest underline decoration-sun decoration-2 underline-offset-4">
            Explore the {viewRoom} view room <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Reveal className="mt-5 flex flex-col items-stretch justify-between gap-5 rounded-3xl border border-forest/15 bg-white p-6 shadow-soft sm:flex-row sm:items-center sm:p-8 md:mt-6 lg:p-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-sun-text">
                {editorial?.pillarsSection?.buyoutEyebrow || 'Group bookings · 8–15 guests'}
              </p>
              <h3 className="mt-1.5 font-display text-2xl font-semibold text-forest">
                {editorial?.pillarsSection?.buyoutTitle || 'A villa all to yourselves.'}
              </h3>
              <p className="mt-1 text-sm text-forest/70">
                {editorial?.pillarsSection?.buyoutDescription || 'Birthdays, family reunions or team retreats—book a private floor or take over the entire 7-BHK Main Villa.'}
              </p>
            </div>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              href={currentWhatsApp(editorial?.pillarsSection?.buyoutWhatsappText || "Hello G'Host Villa! I would like to enquire about a group booking or whole-villa stay.")}
              arrow={false}
            >
              {editorial?.pillarsSection?.buyoutCtaLabel || 'Ask about groups'}
            </Button>
          </Reveal>
        </div>
      </section>

      </>}

      /* 5 · Inside G'Host Villa: 6-Photo Mosaic & Lightbox */
      mist={
      <section className="py-16 md:py-24">
        <div className="wrap">
          <Reveal className="head-gap flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label !text-current">{editorial?.gallerySection?.eyebrow || 'Villa gallery'}</p>
              <RiseHeading className="mt-2 font-display type-section">
                {editorial?.gallerySection?.title || 'Inside G’Host Villa.'}
              </RiseHeading>
            </div>
            <p className="text-sm">{editorial?.gallerySection?.hint || 'Tap any photo to view it full screen.'}</p>
          </Reveal>

          <div
            aria-label="Villa gallery"
            className="grid auto-rows-[150px] grid-cols-2 gap-3 sm:auto-rows-[190px] sm:gap-5 md:grid-cols-4"
          >
            {photos.map((photo, index) => (
              <motion.button
                key={photo.src}
                type="button"
                onClick={(event) => {
                  galleryTriggerRef.current = event.currentTarget
                  setActiveGallery(photo)
                }}
                aria-label={`Open photo: ${photo.alt}`}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.8, delay: (index % 4) * 0.07, ease: [0.22, 0.61, 0.36, 1] }}
                whileTap={{ scale: 0.98 }}
                className={`group relative overflow-hidden rounded-2xl text-left ${
                  index === 0 ? 'row-span-2 md:row-span-3' : ''
                } ${index === 1 ? 'md:row-span-2' : ''} ${index === 2 ? 'md:col-span-2' : ''} ${
                  index === 3 ? 'row-span-2' : index === 4 ? 'md:row-span-2' : ''
                }`}
              >
                <WindowDrift>
                <img
                  src={backendMediaUrl(photo.src)}
                  alt={photo.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                </WindowDrift>
                <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100" aria-hidden="true" />
                <span className="absolute inset-x-3 bottom-3 inline-flex translate-y-2 items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-white opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:inset-x-5 sm:bottom-5">
                  <span>View moment</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      </section>
      }

      /* 7 · Guest Testimonials & Hilltop Video Showcase */
      tail={<>
      <section aria-label="Guest testimonials" className="section-y">
        <div className="wrap">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
            <Reveal className="flex min-h-[26rem] flex-col">
              <p className="label">{editorial?.testimonialsSection?.eyebrow || 'Testimonials'}</p>
              <RiseHeading className="mt-2 font-display text-forest type-section">
                {editorial?.testimonialsSection?.title || 'What guests say.'}
              </RiseHeading>
              <span className="-mb-6 mt-6 block font-serif text-7xl leading-none text-sun-text" aria-hidden="true">“</span>
              <ReviewSlide quote={quote} direction={reviewDirection} onGo={changeReview} />
              <div className="mt-auto flex gap-3 pt-8">
                <RoundButton label="Previous testimonial" onClick={() => changeReview(-1)}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></RoundButton>
                <RoundButton label="Next testimonial" onClick={() => changeReview(1)}><ArrowRight className="h-4 w-4" aria-hidden="true" /></RoundButton>
              </div>
            </Reveal>

            <Reveal delay={0.1} className="relative min-h-[24rem] overflow-hidden rounded-2xl bg-forest-dark sm:min-h-[28rem]">
              <ClipPanel
                src={backendMediaUrl(editorial?.testimonialsSection?.videoSrc || '/videos/stock-hero.mp4')}
                poster={backendMediaUrl(editorial?.testimonialsSection?.videoPoster || '/images/day-aerial.webp')}
                caption={editorial?.testimonialsSection?.videoCaption || 'A little more room to breathe'}
              />
            </Reveal>
          </div>

          {/* Pick a review to read it in full above */}
          <StaggerGrid className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {currentReviews.slice(0, 4).map((r, index) => (
              <StaggerItem key={r.name} className="h-full">
                <button
                  type="button"
                  aria-pressed={index === reviewIndex}
                  onClick={() => setReview([index, index < reviewIndex ? -1 : 1])}
                  className="relative flex h-full w-full flex-col rounded-2xl border border-forest/15 bg-white p-5 text-left transition-colors hover:border-forest/40"
                >
                  {index === reviewIndex && (
                    <motion.span layoutId="chosen-review" transition={{ type: 'spring', stiffness: 260, damping: 30 }} className="pointer-events-none absolute -inset-px rounded-2xl border-2 border-forest" aria-hidden="true" />
                  )}
                  <span className="flex items-center gap-1 text-sun" aria-hidden="true">
                    {Array.from({ length: r.rating }, (_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-sun" />
                    ))}
                  </span>
                  <span className="mt-3 flex-1 text-sm leading-relaxed text-forest/80">“{r.short}”</span>
                  <span className="mt-4 text-xs font-semibold text-forest">
                    {r.name} <span className="font-normal text-forest/70">· {r.country}</span>
                  </span>
                </button>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 8 · Location, Map, Quick FAQ & Closing CTA */}
      <section className="section-pt">
        <div className="wrap grid items-start gap-12 pb-14 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <p className="label">{editorial?.locationSection?.eyebrow || 'Location & map'}</p>
            <RiseHeading className="mt-2 font-display text-forest type-section">
              {editorial?.locationSection?.title || 'Easy to reach, above it all.'}
            </RiseHeading>
            <p className="mt-3 text-sm leading-relaxed text-forest/75">{currentSite.address}</p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-forest/15 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-sun-text">{editorial?.locationSection?.lakesideLabel || 'Lakeside'}</p>
                <p className="mt-1 font-display text-xl font-semibold text-forest">{editorial?.locationSection?.lakesideTime || '~20 mins'}</p>
              </div>
              <div className="rounded-2xl border border-forest/15 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-sun-text">{editorial?.locationSection?.airportLabel || 'Pokhara Airport'}</p>
                <p className="mt-1 font-display text-xl font-semibold text-forest">{editorial?.locationSection?.airportTime || '~30 mins'}</p>
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-forest/15 bg-white">
              <iframe
                title="G'Host Villa location map"
                src={currentMapEmbed}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-56 w-full border-0"
              />
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Button href={currentDirectionsLink} variant="solid" arrow={false} className="w-full">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Get Directions</span>
                </span>
              </Button>
              <Button
                href={currentWhatsApp("Hello G'Host Villa! Could you share directions to the villa?")}
                variant="outline"
                arrow={false}
                className="w-full"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Ask on WhatsApp</span>
                </span>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="label">{editorial?.locationSection?.faqEyebrow || 'FAQ'}</p>
            <RiseHeading className="mt-2 font-display text-forest type-section">
              {editorial?.locationSection?.faqTitle || 'Quick answers.'}
            </RiseHeading>
            <Answers items={currentFaqs.slice(0, 5)} />
            <div className="mt-6">
              <Link
                href={currentFaqHref}
                className="inline-flex items-center gap-2 rounded-full border border-forest/20 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-forest transition hover:border-forest hover:bg-forest hover:text-white"
              >
                <span>{editorial?.locationSection?.faqCtaLabel || 'Read all FAQs'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>

        <CtaBanner />
      </section>
      </>}
      />

      <AnimatePresence>
        {activeGallery && (
          <PhotoViewer photo={activeGallery} src={backendMediaUrl(activeGallery.src)} index={photoIndex} count={photos.length}
            direction={galleryDirection} onGo={changePhoto} onClose={() => setActiveGallery(null)} closeRef={galleryCloseRef} />
        )}
      </AnimatePresence>
    </div>
  )
}
