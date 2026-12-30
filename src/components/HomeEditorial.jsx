'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Images } from 'lucide-react'
import { faqs } from '../data/faq.js'
import { gallery } from '../data/gallery.js'
import { reviews } from '../data/reviews.js'
import { describePrice, rooms } from '../data/rooms.js'
import { directionsLink, mapEmbed, site, stats, waLink } from '../data/site.js'
import { backendMediaUrl, backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'
import { Answers, PhotoViewer, RiseHeading, RoundButton, ViewTabs } from './HomeMotion.jsx'
import KineticNumber from './KineticNumber.jsx'
import { ValleyScene, RangeLine, RoadScene } from './LineScenes.jsx'
import { DuskGround, WindowDrift } from './Parallax.jsx'
import ViewCard from './ViewCard.jsx'
import { Button } from './ui.jsx'

/*
 * The home page after the hero. One pen line draws the hill: the two houses, the range behind them, and the road up from the lake.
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

// To show a clip on a card, add  video: '...'  with the path of a file in public/videos. The image stays as its cover.
const moments = [
  { title: 'Machhapuchhre from the villa', video: '/videos/hero-ridge.mp4', image: '/images/hero-ridge.jpg', position: '60% 30%', shape: 'aspect-[4/5] sm:aspect-[16/9]', alt: 'Machhapuchhre and the Annapurna range above the villa and Pokhara valley' },
  { title: 'Both houses and the valley', image: '/images/about-aerial.jpg', position: '50% 60%', shape: 'aspect-[4/3]', alt: 'The main villa and the pyramid building on the ridge, with Pokhara and a forested hill behind them' },
  { title: 'The roofs from above', video: '/videos/hero-rooftops.mp4', image: '/images/hero-rooftops.jpg', position: '60% 50%', shape: 'aspect-[4/3]', alt: 'The tiled villa roof and the glass-topped pyramid roof seen from directly above' },
]

/** The one heading pattern of the page: title, a line of text, and at most one thing on the right. */
function SectionHead({ title, text, action, light = false }) {
  return (
    <div className="air-gap flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
      <div className="max-w-3xl">
        <RiseHeading className={`font-display type-air ${light ? '' : 'text-forest'}`}>{title}</RiseHeading>
        {text && <p className={`mt-5 max-w-xl text-lg leading-relaxed ${light ? '' : 'text-forest/75'}`}>{text}</p>}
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

function StayCard({ room }) {
  const price = room.price ? `NPR ${Number(room.price).toLocaleString('en-US')}` : 'Ask us'
  return (
    <Link href={`/rooms/${room.slug || room.id}`} className="group block rounded-[1.75rem]">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-forest/5">
        <WindowDrift>
          <img src={backendMediaUrl(room.image)} alt={room.alt || room.name} loading="lazy" className="h-full w-full object-cover transition duration-1000 group-hover:scale-[1.04] motion-reduce:transform-none" />
        </WindowDrift>
      </div>
      <h3 className="mt-6 text-3xl leading-none text-forest">{room.name.replace(/\s*\(.*\)$/, '').replace(/^Entire /, '')}</h3>
      <p className="mt-3 text-base text-forest/75">{room.capacity}</p>
      <p className="mt-1 text-base text-forest"><span className="font-semibold">{price}</span> {room.price ? room.rateType || 'per night' : 'on WhatsApp'}</p>
    </Link>
  )
}

/** One way to book: name, what it covers, price and link on one line. */
function PlanRow({ title, text, price, note, href, cta }) {
  return (
    <li className="grid gap-x-8 gap-y-4 py-9 md:grid-cols-[1fr_1.4fr_auto_10.5rem] md:items-center lg:gap-x-12">
      <h3 className="text-3xl leading-none text-forest lg:text-4xl">{title}</h3>
      <p className="max-w-md text-base leading-relaxed text-forest/75">{text}</p>
      <p className="text-lg font-semibold tabular-nums text-forest md:w-44">
        {price}
        <span className="block text-sm font-normal text-forest/70">{note}</span>
      </p>
      <Button href={href} variant="outline" arrow={false} className="justify-self-start md:w-full">{cta}</Button>
    </li>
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
  const listed = (home?.amenities ?? []).map((item) => item.label).filter((label) => !/breakfast/i.test(label))
  const amenities = listed.length ? listed.join(', ') : 'hot water, Wi-Fi and free parking'
  const times = {
    lakeside: editorial?.locationSection?.lakesideTime || 'About 20 minutes',
    airport: editorial?.locationSection?.airportTime || '30 minutes',
  }
  const whatsApp = (message) => backendWhatsAppLink(currentSite, message) ?? waLink(message)
  const faqHref = (editorial?.locationSection?.faqCtaHref || '/about#faq').replace(/^\/faq\/?(#.*)?$/, (_, hash) => `/about${hash || '#faq'}`)

  // Rooms
  const [stayTab, setStayTab] = useState('all')
  const shelf = useRef(null)
  const pickStays = (id) => {
    setStayTab(id)
    shelf.current?.scrollTo({ left: 0 })
  }
  const moveShelf = (direction) => {
    const step = shelf.current.firstElementChild.offsetWidth + 20
    shelf.current.scrollBy({ left: direction * step, behavior: 'smooth' })
  }
  const backendRooms = backend?.stays?.rooms
  const allRooms = backendRooms?.length ? backendRooms : rooms
  const featuredIds = editorial?.stays?.featuredStayIds?.length ? editorial.stays.featuredStayIds : stayIds
  const stays = useMemo(() => {
    const ids = currentFilters.find((item) => item.id === stayTab)?.roomIds
      ?? stayFilters.find((item) => item.id === stayTab)?.roomIds
      ?? featuredIds
    return ids.map((id) => allRooms.find((room) => room.id === id)).filter(Boolean)
  }, [allRooms, currentFilters, featuredIds, stayTab])

  // Ways to stay: "from" prices come from the lowest-priced room
  const cheapest = allRooms.filter((room) => room.price && room.rateType !== 'per person').sort((a, b) => a.price - b.price)[0]
  const from = (plan) => (cheapest ? `From ${describePrice(cheapest, 2, plan).main}` : 'Ask us')

  // Photos: the four moments first, then the rest of the gallery
  const photos = [
    ...moments.map(({ image, alt }) => ({ src: image, alt })),
    ...currentGallery.filter((photo) => !moments.some((moment) => moment.image === photo.src)),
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

  const head = (
    <>
      {/* Rooms */}
      <section id="stays" className="air">
        <div className="wrap">
          <SectionHead
            title={editorial?.stays?.title || 'Rooms and prices'}
            text={`Breakfast is included with every stay. You also get ${amenities}.`}
            action={<MoreLink href={editorial?.stays?.viewAllHref || '/rooms'}>{editorial?.stays?.viewAllLabel || 'View all rooms'}</MoreLink>}
          />
          <div className="flex items-end justify-between gap-6">
            <div className="min-w-0"><ViewTabs label="Filter stays by group size" options={currentFilters} value={stayTab} onChange={pickStays} /></div>
            <div className="hidden shrink-0 gap-3 md:flex">
              <RoundButton label="Previous rooms" onClick={() => moveShelf(-1)}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></RoundButton>
              <RoundButton label="More rooms" onClick={() => moveShelf(1)}><ArrowRight className="h-4 w-4" aria-hidden="true" /></RoundButton>
            </div>
          </div>
        </div>
        <div className="shelf-frame mt-10">
        <ul ref={shelf} className="shelf no-scrollbar">
          <AnimatePresence mode="popLayout" initial={false}>
            {stays.map((room) => (
              <motion.li key={room.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}>
                <StayCard room={room} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        </div>
      </section>

      {/* Ways to stay */}
      <section id="packages" className="air">
        <div className="wrap">
          <SectionHead title="Meal plans and group stays" action={<MoreLink href="/packages">Work out your price</MoreLink>} />
          <ul className="divide-y divide-forest/15 border-y border-forest/15">
            <PlanRow title="Bed & breakfast" text="A room and breakfast every morning. Order lunch and dinner from the menu when you want them." price={from('BB')} note="per night for two" href="/packages/bb" cta="See rates" />
            <PlanRow title="Half board" text="A room, breakfast, and either lunch or dinner every day." price={from('MAP')} note="per night for two" href="/packages/map" cta="See rates" />
            <PlanRow title="Groups" text="A private section, a whole floor or the whole villa. Welcome drinks and breakfast are included." price="From NPR 1,500" note="per person"
              href={whatsApp(editorial?.pillarsSection?.buyoutWhatsappText || "Hello G'Host Villa! I would like to enquire about a group booking or whole-villa stay.")}
              cta={editorial?.pillarsSection?.buyoutCtaLabel || 'Ask us'} />
          </ul>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-forest/75">
            We can also set up a garden BBQ and bonfire, or flowers and a dinner table for a birthday. Ask when you book.
          </p>
        </div>
      </section>

      {/* Restaurant */}
      <section id="restaurant" className="air pb-40 md:pb-64">
        <div className="wrap text-center">
          <RiseHeading className="font-display type-air text-forest">The pyramid restro and bar</RiseHeading>
          <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-forest/75">
            Nepali and Newari food, pizza, grills and a bar, under the pyramid roof. {currentSite.hours}
          </p>
          <div className="mt-6"><MoreLink href="/menu">See the menu</MoreLink></div>
        </div>
      </section>
    </>
  )

  const day = (
    <section id="gallery" className="pb-24 pt-16 md:pb-40 md:pt-24">
      <div className="wrap">
        <SectionHead
          light
          title="What you wake up to"
          action={(
            <button type="button" onClick={openPhoto(0)} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-white px-6 text-[0.95rem] font-semibold text-forest transition-colors hover:bg-sun">
              <Images className="h-4 w-4" aria-hidden="true" /> See all {photos.length} photos
            </button>
          )}
        />
      </div>
      <RangeLine />
      <div className="wrap relative -mt-2 grid gap-x-5 gap-y-12 sm:grid-cols-2">
        {moments.map((moment, index) => (
          <div key={moment.title} className={index ? '' : 'sm:col-span-2'}>
            <ViewCard {...moment} onOpen={openPhoto(index)} />
          </div>
        ))}
      </div>
    </section>
  )

  const tail = (
    <>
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
    </>
  )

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

      <DuskGround head={head} mist={day} tail={tail} />

      <AnimatePresence>
        {viewerOpen && (
          <PhotoViewer photo={photos[photoIndex]} src={backendMediaUrl(photos[photoIndex].src)} index={photoIndex} count={count}
            direction={photoDirection} onGo={changePhoto} onClose={closePhoto} closeRef={closeRef} />
        )}
      </AnimatePresence>
    </div>
  )
}
