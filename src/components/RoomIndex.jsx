'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { backendMediaUrl } from '../lib/backend.jsx'

const shortName = (room) => room.name.replace(/\s*\(.*\)$/, '').replace(/^Entire /, '')

/** Every stay with its price in one list. On large screens the picture beside it shows the stay being pointed at. */
export default function RoomIndex({ stays }) {
  const [picked, setPicked] = useState(null)
  const shown = stays.find((room) => room.id === picked) ?? stays[0]

  return (
    <div className="grid gap-x-16 lg:grid-cols-[1.05fr_1fr] xl:gap-x-24">
      <div className="relative hidden min-h-[34rem] overflow-hidden rounded-[1.75rem] bg-forest/5 shadow-soft lg:block">
        {stays.map((room) => (
          <img key={room.id} src={backendMediaUrl(room.image)} alt={room === shown ? room.alt || room.name : ''} aria-hidden={room !== shown} loading="lazy" data-active={room === shown || undefined} className="view-layer room-photo h-full w-full object-cover" />
        ))}
      </div>
      <ul className="room-list border-t border-forest/15">
        {stays.map((room) => (
          <li key={room.id} className="border-b border-forest/15">
            <Link href={`/rooms/${room.slug || room.id}`} onMouseEnter={() => setPicked(room.id)} onFocus={() => setPicked(room.id)} data-active={room === shown || undefined}
              className="room-row group grid grid-cols-[5.5rem_1fr] items-center gap-x-5 py-4 text-forest sm:grid-cols-[7rem_1fr_auto] lg:grid-cols-[1fr_auto] lg:py-6">
              <img src={backendMediaUrl(room.image)} alt="" loading="lazy" className="row-span-2 aspect-square w-full rounded-2xl object-cover shadow-soft sm:row-span-1 lg:hidden" />
              <span className="min-w-0">
                <span className="site-serif block text-[1.6rem] leading-[1.05] lg:text-3xl">{shortName(room)}</span>
                <span className="mt-1.5 block text-base text-forest/75">{room.capacity}</span>
              </span>
              <span className="mt-1 flex items-center gap-4 text-base sm:mt-0 sm:text-right">
                <span>
                  <span className="font-semibold tabular-nums">{room.price ? `NPR ${Number(room.price).toLocaleString('en-US')}` : 'Ask us'}</span>
                  <span className="ml-1.5 text-forest/75 sm:ml-0 sm:block sm:text-sm">{room.price ? room.rateType || 'per night' : 'on WhatsApp'}</span>
                </span>
                <ArrowRight className="room-arrow hidden h-5 w-5 lg:block" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
