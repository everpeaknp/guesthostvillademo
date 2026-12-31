'use client'

import { Bath, Car, CheckCircle2, Clock, Coffee, Drumstick, Flame, Utensils, Wifi } from 'lucide-react'
import { lucideByName } from '../lib/lucideByName'
import { backendMediaUrl } from '../lib/backend.jsx'
import IconDock from './IconDock.jsx'
import KineticNumber from './KineticNumber.jsx'
import { Button, Reveal } from './ui.jsx'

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
    <div className={`absolute rounded-2xl border border-forest/10 bg-white px-5 py-3.5 text-forest shadow-soft sm:px-6 sm:py-4 ${className}`}>
      <p className="site-serif text-3xl leading-none sm:text-4xl"><KineticNumber value={value} suffix={suffix} /></p>
      <p className="mt-1.5 text-sm leading-snug text-forest/75">{label}</p>
    </div>
  )
}

const evenings = [
  { label: 'Bonfire', Icon: Flame, match: /bonfire/i },
  { label: 'BBQ', Icon: Drumstick, match: /bbq|barbecue/i },
]

/** The little details of the villa: three photos with two number cards, and the amenities in two columns. */
export default function VillaDetails({ home }) {
  const intro = home?.editorial?.intro
  const listed = home?.amenities?.length ? home.amenities : amenities
  // Evenings on the lawn, added unless the list already names them
  const items = [...listed.map(({ icon, label }, index) => ({ label, Icon: lucideByName(icon, amenityIcons[index] ?? CheckCircle2) })), ...evenings.filter((extra) => !listed.some((item) => extra.match.test(item.label)))]
  return (
    <section id="details" className="air">
      <div className="wrap grid items-center gap-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20">
        <Reveal>
          <div className="grid grid-cols-2 items-start gap-4 sm:gap-6">
            <div className="space-y-4 sm:space-y-6">
              <div className="relative pl-3 pt-4 sm:pl-5 sm:pt-5">
                <img src={backendMediaUrl(intro?.imageMain || '/images/day-aerial.webp')} alt={intro?.imageMainAlt || 'The villa buildings on the forested ridge above Pokhara'} loading="lazy" className="h-56 card-lift w-full rounded-[1.75rem] object-cover shadow-soft object-[50%_58%] sm:h-72" />
                <DetailCard value={Number(intro?.badgeNumber) || 20} suffix=" min" label="from Lakeside" className="left-0 top-0" />
              </div>
              <div className="ml-3 sm:ml-5">
                <img src={backendMediaUrl(intro?.imageGarden || '/images/garden.webp')} alt={intro?.imageGardenAlt || 'The garden with its white elephant statue and lawn'} loading="lazy" className="h-36 card-lift w-full rounded-[1.75rem] object-cover shadow-soft sm:h-48" />
              </div>
            </div>
            <div className="relative mt-8 pb-8 sm:mt-10 sm:pb-9">
              <img src={backendMediaUrl(intro?.imagePyramid || '/images/pyramid.webp')} alt={intro?.imagePyramidAlt || 'The pyramid house and restaurant with the mountains behind it'} loading="lazy" className="h-80 card-lift w-full rounded-[1.75rem] object-cover shadow-soft object-[32%_50%] sm:h-[28rem]" />
              <DetailCard value={15} label="guests at most" className="bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap text-center" />
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="max-w-lg">
          <h2 className="font-display type-air text-forest">{(intro?.title || 'Stay, dine & gather').replace(/\.$/, '')}</h2>
          <p className="mt-5 text-lg leading-relaxed text-forest/75">Rooms in two houses, a restaurant under the pyramid roof, and a garden to sit out in.</p>
          <div className="mt-7"><IconDock label="Villa amenities" items={items} /></div>
          <div className="mt-9"><Button href={intro?.primaryCtaHref || '/rooms'} variant="solid" arrow={false}>{intro?.primaryCtaLabel || 'Explore rooms'}</Button></div>
        </Reveal>
      </div>
    </section>
  )
}
