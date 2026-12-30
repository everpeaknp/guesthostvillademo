'use client'

import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { MAP_ADD, MAX_GUESTS, WHATSAPP_FROM, costSpan, formatNpr, priceFor, recommendedFor } from '../data/rooms.js'
import { stayQuery } from '../lib/booking.js'
import { backendMediaUrl } from '../lib/backend.jsx'
import { Button } from './ui.jsx'

const meals = [
  { id: 'BB', label: 'breakfast only', image: '/images/menu/villa-special-breakfast.jpg', alt: 'Breakfast plate with eggs, toast, sausages and fruit', includes: 'Breakfast every morning. Order lunch and dinner from the menu when you want them.' },
  { id: 'MAP', label: 'breakfast and one meal', image: '/images/menu/thali-set.jpg', alt: 'Nepali thali with rice, dal, vegetables and pickles', includes: 'Breakfast every morning, and lunch or dinner every day.' },
]

/** The guest finishes a sentence and the lowest fitting price answers it. Same price rules as the rooms and packages pages. */
export default function StayPlanner({ rooms, mapAdd = MAP_ADD, whatsApp }) {
  const [guests, setGuests] = useState(2)
  const [plan, setPlan] = useState('BB')
  const meal = meals.find((item) => item.id === plan)
  const best = recommendedFor(guests)
    .map((stay) => rooms.find((room) => room.id === stay.id) ?? stay)
    .map((room) => ({ room, span: costSpan(room, guests, plan, mapAdd) }))
    .filter((item) => item.span)
    .sort((a, b) => a.span.min - b.span.min)[0]
  const price = best && guests < WHATSAPP_FROM ? priceFor(best.room, guests, plan, mapAdd) : null
  const people = `${guests} ${guests === 1 ? 'guest' : 'guests'}`
  const step = 'grid h-12 w-12 shrink-0 place-items-center rounded-full border border-forest/25 text-forest transition-colors hover:bg-forest hover:text-white disabled:pointer-events-none disabled:opacity-30'

  return (
    <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1.35fr_1fr] xl:gap-x-24">
      <div>
        <div className="site-serif text-[1.9rem] leading-[1.25] text-forest sm:text-4xl lg:text-5xl">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>There {guests === 1 ? 'is' : 'are'}</span>
            <span role="group" aria-label="Number of guests" className="inline-flex items-center gap-3">
              <button type="button" aria-label="One guest fewer" disabled={guests <= 1} onClick={() => setGuests(guests - 1)} className={step}><Minus className="h-4 w-4" aria-hidden="true" /></button>
              <span aria-live="polite" className="min-w-[1.2em] text-center tabular-nums">{guests}</span>
              <button type="button" aria-label="One guest more" disabled={guests >= MAX_GUESTS} onClick={() => setGuests(guests + 1)} className={step}><Plus className="h-4 w-4" aria-hidden="true" /></button>
            </span>
            <span>of us,</span>
          </p>
          <div role="group" aria-label="Meals" className="mt-4 lg:mt-6">
            <span>and we would like </span>
            {meals.map((item, index) => (
              <span key={item.id}>
                {index > 0 && <span className="text-forest/75"> or </span>}
                <button type="button" aria-pressed={plan === item.id} onClick={() => setPlan(item.id)} className="meal-choice">{item.label}</button>
              </span>
            ))}
          </div>
        </div>

        <div aria-live="polite" className="mt-10 border-t border-forest/15 pt-8 lg:mt-14">
          <p className="site-serif text-5xl leading-none tabular-nums text-forest lg:text-6xl">
            {price ? formatNpr(price.total ?? price.min) : 'Ask us for a price'}
          </p>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-forest/75">
            {price
              ? `${price.kind === 'range' ? 'From, a' : 'A'} night for ${people} in the ${best.room.name.replace(/\s*\(.*\)$/, '').replace(/^Entire /, '')}. ${meal.includes}`
              : `Groups of ${WHATSAPP_FROM} or more get a private section, a whole floor or the whole villa. We confirm the rooms and the price on WhatsApp.`}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {price
              ? <Button href={`/rooms/${best.room.slug || best.room.id}${stayQuery({ guests, guestTypes: { adults: guests, children: 0 }, plan })}`} variant="solid" arrow={false}>See this room</Button>
              : <Button href={whatsApp(`Hello G'Host Villa! We are ${people} and would like ${meal.label}. Which rooms do you suggest, and what is the price?`)} variant="solid" arrow={false}>Ask on WhatsApp</Button>}
            <Button href="/packages" variant="outline" arrow={false}>Compare all rates</Button>
          </div>
        </div>
      </div>

      <div className="plate-frame relative mx-auto aspect-square w-full max-w-[20rem] lg:max-w-[27rem]">
        {meals.map((item) => (
          <img key={item.id} src={backendMediaUrl(item.image)} alt={item.id === plan ? item.alt : ''} aria-hidden={item.id !== plan} loading="lazy" data-meal={item.id} data-active={item.id === plan || undefined} className="view-layer plate h-full w-full object-cover" />
        ))}
      </div>
    </div>
  )
}
