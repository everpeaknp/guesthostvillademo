'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Bath, BedDouble, Coffee, Mountain, Users, Wifi } from 'lucide-react'
import { backendMediaUrl, useBackendData } from '../lib/backend.jsx'
import { lucideByName } from '../lib/lucideByName'
import { roomAmenityText } from '../lib/roomDetails.js'

/**
 * Full-bleed rounded portrait photo card with a soft bottom gradient,
 * bold white title, and optional frosted feature icons with hover tooltips.
 */
export default function RoomCard({
  room,
  href,
  featured = false,
  showIcons = false,
  plan = 'BB',
  badgeText,
  className = '',
}) {
  const backend = useBackendData()
  const [activeIcon, setActiveIcon] = useState(null)
  const customCardIcons = backend?.stays?.roomDetailSettings?.cardIcons
  const slug = room.slug || room.id
  const targetHref = href || `/rooms/${slug}`
  const sizeClass = featured
    ? 'h-[21rem] sm:h-[26rem] lg:h-[31rem]'
    : 'h-[19.5rem] sm:h-[24rem] lg:h-[24.5rem]'

  const amenityIcons = customCardIcons?.length
    ? customCardIcons.map((it) => ({
        icon: lucideByName(it.icon, Wifi),
        label: plan === 'MAP' && /breakfast/i.test(it.label) ? 'Meals included' : roomAmenityText(it.label),
      }))
    : [
        { icon: Wifi, label: 'Free Wi-Fi' },
        { icon: Bath, label: 'Hot water' },
        { icon: Coffee, label: plan === 'MAP' ? 'Meals included' : 'Breakfast included' },
      ]

  const icons = showIcons
    ? [
        room.capacity ? { icon: Users, label: room.capacity, mobileShowText: true } : null,
        room.bed ? { icon: BedDouble, label: room.bed, mobileShowText: true } : null,
        ...amenityIcons,
        room.views?.length
          ? {
              icon: Mountain,
              label: room.views.includes('mountain') ? 'Mountain view' : 'City view',
              mobileShowText: true,
            }
          : null,
      ].filter(Boolean)
    : []

  return (
    <Link
      href={targetHref}
      className={`group/card relative block w-full overflow-hidden rounded-[24px] bg-forest-dark shadow-soft transition-transform duration-300 ${showIcons ? '' : 'hover:-translate-y-1'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2 sm:rounded-[28px] ${sizeClass} ${className}`}
    >
      <img
        src={backendMediaUrl(room.image)}
        alt={room.alt || room.name}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover/card:scale-105"
      />
      {showIcons ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/20"
          />

          {/* Top-left text */}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-5 sm:p-7">
            <div>
              {badgeText && (
                <span className="mb-2 inline-flex items-center rounded-full bg-sun px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-white shadow-sm">
                  {badgeText}
                </span>
              )}
              <h3 className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-white drop-shadow-xs sm:text-2xl">
                {room.name || room.title}
              </h3>
            </div>
          </div>

          {/* Bottom-right icons: mobile-responsive tap + desktop hover expansion */}
          {icons.length > 0 && (
            <div className="absolute bottom-0 right-0 max-w-[92%] rounded-tl-[2.25rem] bg-white py-2 pl-5 pr-3 shadow-[0_-6px_24px_rgba(0,0,0,0.15)] sm:w-[74%] sm:rounded-tl-[3rem] sm:py-3 sm:pl-9 sm:pr-5">
              <ul
                className="flex flex-wrap items-center justify-end gap-1.5 sm:justify-center sm:gap-2"
                aria-label="Room features"
              >
                {icons.map(({ icon: Ico, label }) => {
                  const isActive = activeIcon === label
                  return (
                    <li
                      key={label}
                      className={`group/icon relative h-7 w-7 ${isActive ? 'z-20' : 'hover:z-10'}`}
                    >
                      <button
                        type="button"
                        aria-label={label}
                        aria-expanded={isActive}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setActiveIcon((prev) => (prev === label ? null : label))
                        }}
                        className={`absolute right-0 top-0 inline-flex h-7 min-w-7 items-center justify-center overflow-hidden rounded-full border px-[0.4rem] transition-[background-color,border-color,color,box-shadow] duration-300 ${
                          isActive
                            ? 'border-sun bg-sun text-forest-dark shadow-md'
                            : 'border-forest-dark/60 bg-white/95 text-forest-dark group-hover/icon:border-sun group-hover/icon:bg-sun group-hover/icon:shadow-md'
                        }`}
                      >
                        <Ico className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span
                          className={`overflow-hidden whitespace-nowrap text-[0.66rem] font-bold leading-none transition-[max-width,opacity,margin] duration-300 sm:text-[0.68rem] ${
                            isActive
                              ? 'ml-1.5 mr-1 max-w-[10.5rem] opacity-100 sm:max-w-[12rem]'
                              : 'max-w-0 opacity-0 group-hover/icon:ml-1.5 group-hover/icon:mr-1 group-hover/icon:max-w-[10.5rem] group-hover/icon:opacity-100 sm:group-hover/icon:max-w-[12rem]'
                          }`}
                        >
                          {label}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <h3 className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-white sm:text-2xl">
              {room.name || room.title}
            </h3>
          </div>
        </>
      )}
    </Link>
  )
}
