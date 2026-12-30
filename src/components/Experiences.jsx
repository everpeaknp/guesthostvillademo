'use client'

import { useState } from 'react'
import { backendMediaUrl } from '../lib/backend.jsx'

const experiences = [
  { title: 'Wake up above the mist', text: 'On cool mornings cloud fills the valley, and the villa sits above it.', image: '/images/hero-mist.jpg', position: '78% 50%', alt: 'Both houses above a valley filled with morning mist' },
  { title: 'Breakfast by the pyramid', text: 'Breakfast is served in the pyramid, with the Annapurnas behind it.', image: '/images/pyramid.webp', position: '32% 50%', alt: 'The pyramid building with the Annapurna range behind it' },
  { title: 'Garden BBQ and bonfire', text: 'Grilled plates and a fire on the lawn. Ask when you book.', image: '/images/garden.webp', position: '35% 50%', alt: 'The garden with its white elephant statue, ferns and lawn' },
  { title: 'Birthdays and reunions', text: 'We can set up flowers, a cake and a dinner table for your group.', image: '/images/night-aerial.webp', position: '55% 82%', alt: 'The villa lit up in the evening among dark trees' },
]

/** Four tall pictures side by side. The one being pointed at opens up; on phones they stack, all open. */
export default function Experiences() {
  const [open, setOpen] = useState(0)
  return (
    <ul className="doors">
      {experiences.map((item, index) => (
        <li key={item.title} data-open={index === open || undefined} onMouseEnter={() => setOpen(index)} className="door">
          <button type="button" aria-expanded={index === open} onClick={() => setOpen(index)} onFocus={() => setOpen(index)} className="door-button">
            <img src={backendMediaUrl(item.image)} alt={item.alt} loading="lazy" style={{ objectPosition: item.position }} className="absolute inset-0 h-full w-full object-cover" />
            <span aria-hidden="true" className="door-shade" />
            <span className="door-words">
              <span className="site-serif block text-3xl leading-[1.05] lg:text-[2.1rem]">{item.title}</span>
              <span className="door-text">{item.text}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
