'use client'

import { Bath, Car, Check, CheckCircle2, Clock, Coffee, Utensils, Wifi } from 'lucide-react'
import { lucideByName } from '../lib/lucideByName'
import { isCancellationClaim } from '../lib/roomDetails.js'
import { backendMediaUrl } from '../lib/backend.jsx'
import KineticNumber from './KineticNumber.jsx'
import { Button, Reveal } from './ui.jsx'

const directBenefits = [{ label: 'Best direct rate' }, { label: 'Instant WhatsApp reply' }]
const amenityIcons = [Wifi, Bath, Car, Coffee, Clock, Utensils]
const amenities = [
  { label: 'Free Wi-Fi' },
  { label: 'Hot water' },
  { label: 'Free parking' },
  { label: 'Breakfast included' },
  { label: 'Check-in 2 PM' },
  { label: 'Pyramid restro & bar' },
]

function DetailCard({ value, suffix, label, className }) {
  return (
    <div className={`absolute rounded-2xl border border-forest/10 bg-white px-5 py-3.5 text-forest shadow-[0_16px_36px_rgba(20,41,29,0.14)] sm:px-6 sm:py-4 ${className}`}>
      <p className="site-serif text-3xl leading-none sm:text-4xl"><KineticNumber value={value} suffix={suffix} /></p>
      <p className="mt-1.5 text-sm leading-snug text-forest/75">{label}</p>
    </div>
  )
}

/** The little details of the villa: three photos with two number cards, a short checklist, and amenities that open to show their name. */
export default function VillaDetails({ home }) {
  const intro = home?.editorial?.intro
  const benefits = (home?.directBenefits?.length ? home.directBenefits : directBenefits).filter((item) => !isCancellationClaim(item.label))
  const items = home?.amenities?.length ? home.amenities : amenities
  return (
    <section id="details" className="air">
      <div className="wrap grid items-center gap-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20">
        <Reveal>
          <div className="grid grid-cols-2 items-start gap-4 sm:gap-6">
            <div className="space-y-4 sm:space-y-6">
              <div className="relative pl-3 pt-4 sm:pl-5 sm:pt-5">
                <img src={backendMediaUrl(intro?.imageMain || '/images/day-aerial.webp')} alt={intro?.imageMainAlt || 'The villa buildings on the forested ridge above Pokhara'} loading="lazy" className="h-56 w-full rounded-[1.75rem] object-cover object-[50%_58%] sm:h-72" />
                <DetailCard value={Number(intro?.badgeNumber) || 20} suffix=" min" label="from Lakeside" className="left-0 top-0" />
              </div>
              <div className="ml-3 sm:ml-5">
                <img src={backendMediaUrl(intro?.imageGarden || '/images/garden.webp')} alt={intro?.imageGardenAlt || 'The garden with its white elephant statue and lawn'} loading="lazy" className="h-36 w-full rounded-[1.75rem] object-cover sm:h-48" />
              </div>
            </div>
            <div className="relative mt-8 pb-8 sm:mt-10 sm:pb-9">
              <img src={backendMediaUrl(intro?.imagePyramid || '/images/pyramid.webp')} alt={intro?.imagePyramidAlt || 'The pyramid house and restaurant with the mountains behind it'} loading="lazy" className="h-80 w-full rounded-[1.75rem] object-cover object-[32%_50%] sm:h-[28rem]" />
              <DetailCard value={15} label="guests at most" className="bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap text-center" />
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="max-w-lg">
          <h2 className="font-display type-air text-forest">{(intro?.title || 'Stay, dine & gather').replace(/\.$/, '')}</h2>
          <p className="mt-5 text-lg leading-relaxed text-forest/75">Rooms in two houses, a restaurant under the pyramid roof, and a garden to sit out in.</p>
          <ul className="mt-7 space-y-3 text-base text-forest">
            {benefits.map(({ label }) => (
              <li key={label} className="flex items-center gap-3"><Check className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />{label}</li>
            ))}
          </ul>
          <ul aria-label="Villa amenities" className="amenities mt-7 flex flex-wrap content-start gap-2">
            {items.map(({ icon, label }, index) => {
              const Ico = lucideByName(icon, amenityIcons[index] ?? CheckCircle2)
              return (
                <li key={label}>
                  <button type="button" aria-label={label} className="amenity group">
                    <Ico className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="amenity-name">{label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="mt-9"><Button href={intro?.primaryCtaHref || '/rooms'} variant="solid" arrow={false}>{intro?.primaryCtaLabel || 'Explore rooms'}</Button></div>
        </Reveal>
      </div>
    </section>
  )
}
