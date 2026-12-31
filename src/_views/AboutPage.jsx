'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { PageHeader } from '../components/ui.jsx'
import FaqContent from '../components/FaqContent.jsx'
import { directionsLink, site, telLink, waLink } from '../data/site.js'
import { backendMediaUrl, backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'
import { useKitchenStatus } from '../lib/kitchen.js'

const ease = [0.22, 1, 0.36, 1]

const estateFacts = [
  { label: 'Estate layout', value: 'Crystal Pyramid Dome and the 7BHK Main Villa' },
  { label: 'Architecture', value: 'Japanese-inspired, with timber rooms' },
  { label: 'Dining & bar', value: 'Restaurant under the pyramid roof, and a bottle bar' },
  { label: 'Location', value: 'Sarangkot Road, 20 minutes from Lakeside' },
]

const estateZones = [
  {
    id: 'pyramid',
    tab: 'Crystal Pyramid Dome',
    tag: 'Pyramid Building · 2 Bedrooms',
    title: 'Crystal Pyramid Dome House',
    description:
      'A standalone glass-topped dome house with two private bedrooms: one facing the Annapurna peaks and one overlooking Pokhara city lights. Take a single room or book the entire dome.',
    image: '/images/pyramid.webp',
    alt: 'Crystal Pyramid Dome House at G’Host Villa',
    specs: [
      { label: 'Rooms', value: 'Mountain View (MV) & City View (CV)' },
      { label: 'Group size', value: '1–4 per room · up to 7 for whole dome' },
      { label: 'Starting rate', value: 'From NPR 5,800 / night (BB included)' },
    ],
    links: [
      { label: 'Mountain View Room', href: '/rooms/mountain-view-room' },
      { label: 'City View Room', href: '/rooms/city-view-room' },
      { label: 'Entire Dome House', href: '/rooms/pyramid-dome-house' },
    ],
  },
  {
    id: 'top-floor',
    tab: 'Villa Top 2BHK Floor',
    tag: 'Main Villa · Upper Floor',
    title: 'Entire 2BHK Top Floor',
    description:
      'A private apartment for a family or a group of friends: two interlocking bedrooms, four beds including the living-area and sun beds, a hall with dining space, a kitchen and a balcony.',
    image: '/images/hero.webp',
    alt: 'Main Villa upper 2BHK floor overlooking Pokhara valley',
    specs: [
      { label: 'Layout', value: '2 interlocking bedrooms · hall · kitchen · balcony' },
      { label: 'Group size', value: '2–4 standard · up to 6 guests' },
      { label: 'Starting rate', value: 'NPR 8,500 – 12,500 / night' },
    ],
    links: [
      { label: 'Villa Top (2BHK)', href: '/rooms/villa-top-floor' },
      { label: 'See packages', href: '/packages' },
    ],
  },
  {
    id: 'ground-wing',
    tab: 'Suite & Group Wing',
    tag: 'Main Villa · Ground Level',
    title: 'Ground-Floor Suite & Private Group Section',
    description:
      'These rooms open toward the garden. The Suite sleeps two to four. The Private Group Section has three bedrooms and is priced per person.',
    image: '/images/room-deluxe.webp',
    alt: 'Warm timber bedroom in the ground wing of G’Host Villa',
    specs: [
      { label: 'Layout', value: 'Suite (2 rooms + mini single) · 3-bed Group Wing' },
      { label: 'Group size', value: '2–4 in Suite · 4–8 in Group · up to 15 whole villa' },
      { label: 'Starting rate', value: 'Suite from NPR 4,800 · Group NPR 1,500 pp' },
    ],
    links: [
      { label: 'Suite', href: '/rooms/suite' },
      { label: 'Private Group Section', href: '/rooms/group-section' },
      { label: 'Whole Villa (7BHK)', href: '/rooms/whole-villa' },
    ],
  },
  {
    id: 'restro-garden',
    tab: 'Restro, Bar & Garden',
    tag: 'Dining & Outdoor Grounds',
    title: 'Pyramid Restro, Bottle Bar & Garden Lawn',
    description:
      'Breakfast is served in the pyramid. Outside there is a lawn with an elephant statue and a fireplace for evening BBQs.',
    image: '/images/garden.webp',
    alt: 'Garden lawn and outdoor dining area at G’Host Villa',
    specs: [
      { label: 'Kitchen hours', value: 'Open daily · 7:00 AM – 10:00 PM' },
      { label: 'Menu highlights', value: 'Nepali, Newari, momo, wood-fired plates & BBQ' },
      { label: 'Meal upgrade', value: 'MAP dinner/lunch plan available on any stay' },
    ],
    links: [
      { label: 'Food & drinks menu', href: '/menu' },
      { label: 'Group packages', href: '/packages' },
    ],
  },
]

const hostingLedger = [
  { title: 'Meals', text: 'Breakfast is cooked each morning. The restaurant and bar are open from 7:00 AM to 10:00 PM for Nepali and Newari food, pizza and grills.' },
  { title: 'Space', text: 'The two buildings have separate entrances. Take one room as a couple, or the whole 7BHK villa for up to 15 guests.' },
  { title: 'Celebrations', text: 'We can set up the garden, the outdoor BBQ and a bonfire for birthdays, family reunions and small retreats.' },
  { title: 'Questions', text: 'Message our on-site team on WhatsApp about transport, extra beds, meals or your arrival time.' },
]

const houseRules = [
  'Check-in from 2:00 PM · Check-out by 10:00 AM',
  'Please keep noise down at night',
  'Extra beds & floor mattresses available for larger groups',
]

const siteFacilities = [
  'Free on-site parking for cars & scooters',
  'Wi-Fi in both buildings',
  'Attached bathrooms with hot water in stays',
  'Garden lawns, sun deck & bottle bar access',
]

/** Tab labels used to carry a "01 ·" prefix; tabs are not a sequence, so strip it if CMS data still has one. */
const tabLabel = (zone) => String(zone.tab ?? zone.title).replace(/^\s*\d+\s*[·.:)\-–]\s*/, '')

export default function AboutPage() {
  const backend = useBackendData()
  const about = backend?.about
  const content = about?.content ?? {}
  const currentSite = backend?.site ?? site
  const facts = about?.estateFacts?.length ? about.estateFacts : estateFacts
  const zones = about?.estateZones?.length ? about.estateZones : estateZones
  const ledger = about?.hostingLedger?.length ? about.hostingLedger : hostingLedger
  const rules = about?.houseRules?.length ? about.houseRules : houseRules
  const facilities = about?.siteFacilities?.length ? about.siteFacilities : siteFacilities
  const whatsapp = (message) => backendWhatsAppLink(currentSite, message) ?? waLink(message)
  const tel = currentSite.phoneTel ? `tel:${currentSite.phoneTel}` : telLink
  const directions = currentSite.directionsLink ?? directionsLink
  const kitchen = useKitchenStatus()

  const [pickedId, setPickedId] = useState(null)
  const activeZone = zones.find((z) => z.id === pickedId) ?? zones[0]
  const tabRefs = useRef({})

  const selectZone = (id, focus = false) => {
    setPickedId(id)
    const el = tabRefs.current[id]
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    if (focus) el?.focus({ preventScroll: true })
  }

  const onTabKeyDown = (e) => {
    const i = zones.findIndex((z) => z.id === activeZone.id)
    let next = null
    if (e.key === 'ArrowRight') next = (i + 1) % zones.length
    else if (e.key === 'ArrowLeft') next = (i - 1 + zones.length) % zones.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = zones.length - 1
    if (next === null) return
    e.preventDefault()
    selectZone(zones[next].id, true)
  }

  const title = content.title || 'About G’Host Villa'
  const link = 'inline-flex min-h-12 items-center text-base underline underline-offset-4 hover:text-sun-text'
  const solid = 'inline-flex min-h-12 items-center justify-center rounded-full bg-sun px-6 text-base font-semibold text-white transition hover:bg-sun-dark active:scale-[0.98]'
  const section = 'section-y'

  return (
    <div className="overflow-x-clip bg-white text-forest [&_h2]:font-semibold [&_h3]:font-semibold">
      {/* Masthead */}
      <PageHeader
        title={title}
        text={content.subtitle || 'A family-run villa with two buildings, a garden and a restaurant on the Sarangkot ridge, facing the Annapurnas.'}
      >
          <div className="mt-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-8">
            <Link href="/rooms" className={solid}>See the rooms</Link>
            <Link href="/packages" className={link}>Packages</Link>
            <a href="#faq" className={link}>FAQs</a>
          </div>

          <img
            src={backendMediaUrl(content.profileImage || '/images/day-aerial.webp')}
            alt={content.profileImageAlt || 'Aerial view of G’Host Villa buildings along the Sarangkot ridge'}
            decoding="async"
            className="mt-12 aspect-[5/4] w-full rounded-2xl object-cover shadow-soft object-[50%_58%] sm:aspect-[16/9] md:mt-16 lg:aspect-[21/9]"
          />
      </PageHeader>

      {/* Story and facts */}
      <section className={section}>
        <div className="wrap grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="space-y-10">
            <div>
              <h2 className="font-display type-sub text-forest">{content.whyTitle || 'Why Sarangkot'}</h2>
              <p className="t-body mt-3 text-muted">
                {content.whyText || 'We built on the ridge between Ranipauwa and Sarangkot because it faces the Annapurna range on one side and the Phewa valley on the other. It is 20 minutes from Lakeside and away from the traffic.'}
              </p>
            </div>
            <div>
              <h2 className="font-display type-sub text-forest">{content.meaningTitle || 'What “G’Host” means'}</h2>
              <p className="t-body mt-3 text-muted">
                {content.meaningText || 'It is short for “your gracious host”. The same team looks after you from the day you arrive to the day you leave, whether you take one room or the whole villa.'}
              </p>
            </div>
          </div>
          <dl className="self-start border-t border-forest/15">
            {facts.map((fact) => (
              <div key={fact.label} className="grid gap-1 border-b border-forest/15 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
                <dt className="t-small text-muted">{fact.label}</dt>
                <dd className="text-base font-medium leading-snug">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/*Spaces */}
      <section className="bg-forest/[0.04] section-y">
        <div className="wrap">
          <div>
            <h2 className="font-display type-section text-forest max-w-2xl">{content.zonesTitle || 'Rooms, restaurant and garden'}</h2>
            {content.zonesSubtitle && <p className="t-body mt-3 max-w-2xl text-muted">{content.zonesSubtitle}</p>}
          </div>

          <div role="tablist" aria-label="Estate zones" onKeyDown={onTabKeyDown} className="no-scrollbar -mx-6 mt-6 flex gap-6 overflow-x-auto border-b border-forest/15 px-6 sm:mx-0 sm:px-0">
            {zones.map((zone) => {
              const selected = zone.id === activeZone.id
              return (
                <button
                  key={zone.id}
                  ref={(el) => { tabRefs.current[zone.id] = el }}
                  id={`zone-tab-${zone.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="zone-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectZone(zone.id)}
                  className={`relative min-h-12 shrink-0 whitespace-nowrap text-base transition-colors ${selected ? 'font-medium text-forest' : 'text-muted hover:text-forest'}`}
                >
                  {tabLabel(zone)}
                  {selected && <motion.span layoutId="zone-underline" className="absolute inset-x-0 -bottom-px h-0.5 bg-forest" transition={{ duration: 0.35, ease }} />}
                </button>
              )
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeZone.id}
              id="zone-panel"
              role="tabpanel"
              aria-labelledby={`zone-tab-${activeZone.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease }}
              className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-16"
            >
              <div className="overflow-hidden rounded-3xl bg-forest-dark shadow-soft">
                <motion.img
                  src={backendMediaUrl(activeZone.image)}
                  alt={activeZone.alt}
                  loading="lazy"
                  decoding="async"
                  initial={{ scale: 1.14 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 1.8, ease }}
                  className="aspect-[4/3] w-full object-cover lg:aspect-auto lg:h-full lg:min-h-[26rem]"
                />
              </div>
              <div>
                <h3 className="t-h3 sm:text-2xl">{activeZone.title}</h3>
                <p className="t-body mt-3 text-muted">{activeZone.description}</p>
                <dl className="mt-6 border-t border-forest/15">
                  {activeZone.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="grid gap-1 border-b border-forest/15 py-3.5 sm:grid-cols-[8.5rem_1fr] sm:gap-4"
                    >
                      <dt className="t-small text-muted">{spec.label}</dt>
                      <dd className="text-base leading-snug">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
                <ul className="mt-4 flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-6">
                  {activeZone.links.map((l) => (
                    <li key={l.href}><Link href={l.href} className={link}>{l.label}</Link></li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Hosting */}
      <section className={section}>
        <div className="wrap grid items-start gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div className="lg:sticky lg:top-28">
            <h2 className="font-display type-section text-forest">{content.hostingTitle || 'What we can arrange'}</h2>
            <p className="t-body mt-4 text-muted">
              {content.hostingSubtitle || 'Tell us how many people are coming and what you need. Our team is on site and can arrange it with you.'}
            </p>
            {kitchen && <p className="t-small mt-4 text-forest">Kitchen: {kitchen.label}</p>}
            <div>
              <a
                href={whatsapp("Hello G'Host Villa! I'd like to talk through a stay with the hosting team.")}
                target="_blank"
                rel="noopener noreferrer"
                className={`${solid} mt-5 w-full sm:w-auto`}
              >
                {content.hostingCtaLabel || 'Message us on WhatsApp'}
              </a>
            </div>
          </div>

          <dl className="border-t border-forest/15">
            {ledger.map((item) => (
              <div key={item.title} className="grid gap-2 border-b border-forest/15 py-6 sm:grid-cols-[9rem_1fr] sm:gap-6">
                <dt className="font-display type-item text-forest">{item.title}</dt>
                <dd className="t-body text-muted">{item.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Good to know */}
      <section className="bg-forest/[0.04] section-y">
        <div className="wrap">
          <div>
            <h2 className="font-display type-section text-forest max-w-2xl">{content.standardsTitle || 'Before you arrive'}</h2>
            <p className="t-body mt-3 text-muted">{currentSite.hours}</p>
          </div>

          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-12">
            <div>
              <h3 className="font-display type-item text-forest">House rules</h3>
              <ul className="mt-4 space-y-3">{rules.map((r) => <li key={r} className="t-body text-muted">{r}</li>)}</ul>
            </div>
            <div>
              <h3 className="font-display type-item text-forest">On site</h3>
              <ul className="mt-4 space-y-3">{facilities.map((f) => <li key={f} className="t-body text-muted">{f}</li>)}</ul>
            </div>
            <div>
              <h3 className="font-display type-item text-forest">Contact</h3>
              <p className="t-body mt-4 text-muted">{currentSite.address}</p>
              <div className="mt-2 flex flex-col">
                <a href={tel} className={link}>{currentSite.phoneDisplay}</a>
                <a href={`mailto:${currentSite.email}`} className={`${link} break-all`}>{currentSite.email}</a>
                <a href={directions} target="_blank" rel="noopener noreferrer" className={link}>Get directions</a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <FaqContent embedded />
    </div>
  )
}
