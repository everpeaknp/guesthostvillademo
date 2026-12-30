'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { faqs } from '../data/faq.js'
import { gallery } from '../data/gallery.js'
import { reviews } from '../data/reviews.js'
import { MAP_ADD, rooms } from '../data/rooms.js'
import { directionsLink, mapEmbed, site, stats, waLink } from '../data/site.js'
import { backendMediaUrl, backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'
import { Answers, PhotoViewer, RiseHeading, ViewTabs } from './HomeMotion.jsx'
import KineticNumber from './KineticNumber.jsx'
import { ValleyScene, RoadScene } from './LineScenes.jsx'
import Experiences from './Experiences.jsx'
import RoomIndex from './RoomIndex.jsx'
import StayPlanner from './StayPlanner.jsx'
import VillaDetails from './VillaDetails.jsx'
import ViewStage from './ViewStage.jsx'
import { Button } from './ui.jsx'

/*
 * The home page after the hero. One pen line draws the hill: the valley below and the road up from the lake.
 * See DESIGN.md. Spacing comes from .air (sections) and .air-gap (under headings); every frame has the same 1.75rem corner.
 */

const trustBadges = [
  { name: 'Google', detail: 'Read the reviews', href: site.social.tripadvisor },
  { name: 'eSewa Hotels', detail: 'See our listing', href: site.social.esewa },
  { name: 'MakeMyTrip', detail: 'See our listing', href: site.social.makemytrip },
]

const stayIds = ['mountain-view-room', 'city-view-room', 'suite', 'pyramid-dome-house', 'villa-top-floor', 'whole-villa']
const stayFilters = [
  { id: 'all', label: 'All stays' },
  { id: 'couples', label: 'For 2 to 4', roomIds: ['mountain-view-room', 'city-view-room', 'suite'] },
  { id: 'groups', label: 'Groups and whole villa', roomIds: ['pyramid-dome-house', 'villa-top-floor', 'whole-villa'] },
]

// To show a clip in a view, add  video: '...'  with the path of a file in public/videos. The image stays as its cover.
const views = [
  { name: 'The mountains', seasonal: true, video: '/videos/hero-ridge.mp4', image: '/images/hero-ridge.jpg', position: '72% 40%', alt: 'Machhapuchhre and the Annapurna range above the villa and Pokhara valley' },
  { name: 'The valley', image: '/images/about-aerial.jpg', position: '60% 50%', alt: 'The main villa and the pyramid building on the ridge, with Pokhara and a forested hill behind them' },
  { name: 'From above', video: '/videos/hero-rooftops.mp4', image: '/images/hero-rooftops.jpg', position: '68% 50%', alt: 'The tiled villa roof and the glass-topped pyramid roof seen from directly above' },
  { name: 'After dark', image: '/images/night-aerial.webp', position: '62% 60%', alt: 'The villa lit up at night among dark forested hills, with the lights of Pokhara behind' },
]

/** The one heading pattern of the page: title, a line of text, and at most one thing on the right. */
function SectionHead({ title, text, action }) {
  return (
    <div className="air-gap flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
      <div className="max-w-3xl">
        <RiseHeading className="font-display type-air text-forest">{title}</RiseHeading>
        {text && <p className="mt-5 max-w-xl text-lg leading-relaxed text-forest/75">{text}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

function MoreLink({ href, children }) {
  return (
    <Link href={href} {...(/^https?:/.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="group inline-flex min-h-11 items-center gap-2 text-base font-semibold text-forest">
      <span className="drawn-link">{children}</span> <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  )
}

export default function HomeEditorial() {
  const backend = useBackendData()
  const home = backend?.home
  const editorial = home?.editorial
  const currentSite = backend?.site ?? site
  const currentStats = backend?.stats?.length ? backend.stats : stats
  const currentTrustBadges = backend?.trustBadges?.length ? backend.trustBadges : trustBadges
  const currentReviews = home?.reviews?.length ? home.reviews : reviews
  const currentFaqs = backend?.faq?.faqs?.length ? backend.faq.faqs : faqs
  const currentGallery = home?.gallery?.length ? home.gallery : gallery
  const currentFilters = home?.stayFilters?.length ? home.stayFilters : stayFilters
  const times = {
    lakeside: editorial?.locationSection?.lakesideTime || 'About 20 minutes',
    airport: editorial?.locationSection?.airportTime || '30 minutes',
  }
  const whatsApp = (message) => backendWhatsAppLink(currentSite, message) ?? waLink(message)
  const faqHref = (editorial?.locationSection?.faqCtaHref || '/about#faq').replace(/^\/faq\/?(#.*)?$/, (_, hash) => `/about${hash || '#faq'}`)

  // Rooms
  const [stayTab, setStayTab] = useState('all')
  const backendRooms = backend?.stays?.rooms
  const allRooms = backendRooms?.length ? backendRooms : rooms
  const featuredIds = editorial?.stays?.featuredStayIds?.length ? editorial.stays.featuredStayIds : stayIds
  const stays = useMemo(() => {
    const ids = currentFilters.find((item) => item.id === stayTab)?.roomIds
      ?? stayFilters.find((item) => item.id === stayTab)?.roomIds
      ?? featuredIds
    return ids.map((id) => allRooms.find((room) => room.id === id)).filter(Boolean)
  }, [allRooms, currentFilters, featuredIds, stayTab])

  // Photos: the four views first, then the rest of the gallery
  const photos = [
    ...views.map(({ image, alt }) => ({ src: image, alt })),
    ...currentGallery.filter((photo) => !views.some((view) => view.image === photo.src)),
  ]
  const [[photoIndex, photoDirection], setPhoto] = useState([-1, 1])
  const viewerOpen = photoIndex >= 0
  const closeRef = useRef(null)
  const triggerRef = useRef(null)
  const count = photos.length
  const changePhoto = (direction) => setPhoto(([index]) => [(index + direction + count) % count, direction])
  const closePhoto = () => setPhoto([-1, 1])
  const openPhoto = (index) => (event) => {
    triggerRef.current = event.currentTarget
    setPhoto([index, 1])
  }

  useEffect(() => {
    if (!viewerOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') setPhoto([-1, 1])
      if (event.key === 'ArrowRight') setPhoto(([index]) => [(index + 1) % count, 1])
      if (event.key === 'ArrowLeft') setPhoto(([index]) => [(index - 1 + count) % count, -1])
      if (event.key === 'Tab') {
        // Keep the focus inside the viewer.
        const buttons = [...closeRef.current.closest('[role="dialog"]').querySelectorAll('button')]
        const next = buttons.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1)
        event.preventDefault()
        buttons[(next + buttons.length) % buttons.length].focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
      triggerRef.current?.focus()
    }
  }, [viewerOpen, count])

  return (
    <div className="bg-white">
      {/* The headline of the hero ends here */}
      <ValleyScene>
        <RiseHeading className="valley-title font-display text-forest">with <span className="script">Pokhara</span> <em>at your feet</em></RiseHeading>
        <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-forest/80">
          {editorial?.intro?.paragraph1 || 'Two houses on the Sarangkot ridge: a main villa, and a pyramid-roofed house with our restaurant. Book one room, one floor or everything, for up to 15 people.'}
        </p>
        <div className="mt-3"><MoreLink href="/about">About the villa</MoreLink></div>
      </ValleyScene>

      {/* Ratings and partners */}
      <section aria-label="Ratings and partners" className="pt-16 md:pt-24">
        <div className="wrap">
          <div className="mx-auto grid max-w-5xl grid-cols-3 gap-x-4 md:gap-x-10">
            {currentStats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="site-serif whitespace-nowrap text-[1.6rem] font-normal leading-none text-black sm:text-6xl lg:text-7xl">
                  <KineticNumber value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="mx-auto mt-3 max-w-[14rem] text-sm leading-snug text-black md:mt-4 md:text-base">{stat.label}</p>
              </div>
            ))}
          </div>
          <ul className="mt-14 flex flex-wrap items-center justify-center gap-x-12 gap-y-2 md:mt-20">
            {currentTrustBadges.map((badge) => (
              <li key={badge.name}>
                <a href={badge.href} target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-11 items-center gap-2 text-sm text-black">
                  <span className="font-semibold underline-offset-4 group-hover:underline">{badge.name}</span>
                  {badge.detail && <span className="text-black/70">{badge.detail}</span>}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <VillaDetails home={home} />

      {/* Rooms */}
      <section id="stays" className="air">
        <div className="wrap">
          <SectionHead
            title={editorial?.stays?.title || 'Rooms and prices'}
            text="Breakfast is included with every stay."
            action={<MoreLink href={editorial?.stays?.viewAllHref || '/rooms'}>{editorial?.stays?.viewAllLabel || 'View all rooms'}</MoreLink>}
          />
          <ViewTabs label="Filter stays by group size" options={currentFilters} value={stayTab} onChange={setStayTab} />
          <div className="mt-10"><RoomIndex key={stayTab} stays={stays} /></div>
        </div>
      </section>

      {/* Meals, groups and the price */}
      <section id="packages" className="air">
        <div className="wrap">
          <SectionHead title="Plan your stay" />
          <StayPlanner rooms={allRooms} mapAdd={backend?.stays?.MAP_ADD ?? MAP_ADD} whatsApp={whatsApp} />
        </div>
      </section>

      {/* Experiences */}
      <section id="experiences" className="air">
        <div className="wrap">
          <SectionHead title="Things to do here" text="Close by, people paraglide from Sarangkot and row on Phewa Lake." />
          <Experiences />
        </div>
      </section>

      {/* Restaurant */}
      <section id="restaurant" className="air">
        <div className="wrap text-center">
          <RiseHeading className="font-display type-air text-forest">The pyramid restro and bar</RiseHeading>
          <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-forest/75">
            Nepali and Newari food, pizza, grills and a bar, under the pyramid roof. {currentSite.hours}
          </p>
          <div className="mt-6"><MoreLink href="/menu">See the menu</MoreLink></div>
        </div>
      </section>

      <ViewStage title="Around the villa" views={views} photoCount={photos.length} onOpen={openPhoto} />

      {/* Reviews */}
      <section aria-label="Guest reviews" className="air">
        <div className="wrap">
          <SectionHead title={editorial?.testimonialsSection?.title || 'Guest reviews'} action={<MoreLink href={currentSite.social?.tripadvisor ?? site.social.tripadvisor}>Read them on Google</MoreLink>} />
          <ul className="grid gap-x-16 md:grid-cols-2">
            {currentReviews.slice(0, 4).map((review) => (
              <li key={review.name} className="border-t border-forest/15 py-10">
                <blockquote className="font-display text-2xl leading-[1.25] text-forest lg:text-3xl lg:leading-[1.2]">{review.text}</blockquote>
                <p className="mt-5 text-sm text-forest/70"><span className="font-semibold text-forest">{review.name}</span>, {review.country}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Getting here */}
      <section id="location" className="air overflow-x-clip">
        <div className="wrap relative z-10">
          <RiseHeading className="font-display type-air text-forest">{editorial?.locationSection?.title || 'Getting here'}</RiseHeading>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-forest/75">
            {`${times.lakeside} from Lakeside, ${times.airport} from Pokhara Airport. We are on ${currentSite.address}.`}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button href={currentSite.directionsLink ?? directionsLink} variant="solid" arrow={false}>Get directions</Button>
            <Button href={whatsApp("Hello G'Host Villa! Could you share directions to the villa?")} variant="outline" arrow={false}>Ask on WhatsApp</Button>
          </div>
        </div>
        <RoadScene from="Lakeside" to="G’Host Villa" />
      </section>

      {/* Map and questions */}
      <section className="pb-24 md:pb-44">
        <div className="wrap grid items-start gap-14 lg:grid-cols-2 lg:gap-20">
          <iframe title="G'Host Villa location map" src={currentSite.mapEmbed ?? mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full rounded-[1.75rem] border-0 bg-forest/5 lg:h-[34rem]" />
          <div>
            <h2 className="font-display type-section text-forest">{editorial?.locationSection?.faqTitle || 'Common questions'}</h2>
            <div className="mt-8"><Answers items={currentFaqs.slice(0, 6)} /></div>
            <div className="mt-6"><MoreLink href={faqHref}>{editorial?.locationSection?.faqCtaLabel || 'Read all FAQs'}</MoreLink></div>
          </div>
        </div>
      </section>

      <AnimatePresence>
        {viewerOpen && (
          <PhotoViewer photo={photos[photoIndex]} src={backendMediaUrl(photos[photoIndex].src)} index={photoIndex} count={count}
            direction={photoDirection} onGo={changePhoto} onClose={closePhoto} closeRef={closeRef} />
        )}
      </AnimatePresence>
    </div>
  )
}
