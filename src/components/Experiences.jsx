'use client'

import { useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { useRef, useEffect } from 'react'
import { backendMediaUrl } from '../lib/backend.jsx'

// In the order of a day at the villa.
const experiences = [
  { when: 'Morning', title: 'Wake up above the mist', text: 'On cool mornings cloud fills the valley, and the villa sits above it.', image: '/images/hero-mist.jpg', position: '78% 50%', alt: 'Both houses above a valley filled with morning mist' },
  { when: 'Breakfast', title: 'Breakfast by the pyramid', text: 'Breakfast is served in the pyramid, with the Annapurnas behind it.', image: '/images/pyramid.webp', position: '32% 50%', alt: 'The pyramid building with the Annapurna range behind it' },
  { when: 'Evening', title: 'Garden BBQ and bonfire', text: 'Grilled plates and a fire on the lawn. Ask when you book.', image: '/images/garden.webp', position: '35% 50%', alt: 'The garden with its white elephant statue, ferns and lawn' },
  { when: 'After dark', title: 'Birthdays and reunions', text: 'We can set up flowers, a cake and a dinner table for your group.', image: '/images/night-aerial.webp', position: '55% 82%', alt: 'The villa lit up in the evening among dark trees' },
]

const picture = (item) => <img src={backendMediaUrl(item.image)} alt={item.alt} loading="lazy" style={{ objectPosition: item.position }} className="h-full w-full object-cover" />

function Moment({ item, index, active, onReach }) {
  const ref = useRef(null)
  const middle = useInView(ref, { margin: '-50% 0px -50% 0px' })
  useEffect(() => { if (middle) onReach(index) }, [middle])
  return (
    <li ref={ref} className="lg:flex lg:min-h-[68vh] lg:items-center">
      <div className="mb-5 aspect-[4/3] overflow-hidden rounded-[1.75rem] shadow-soft lg:hidden">{picture(item)}</div>
      <div className={`border-l-2 pl-6 transition-[opacity,border-color] duration-500 ${active ? 'border-sun' : 'border-forest/15 lg:opacity-40'}`}>
        <p className="text-lg text-forest/70">{item.when}</p>
        <h3 className="mt-1 font-display text-[2rem] leading-[1.05] text-forest lg:text-5xl">{item.title}</h3>
        <p className="mt-4 max-w-md text-lg leading-relaxed text-forest/75">{item.text}</p>
      </div>
    </li>
  )
}

/** A day up here: the words move past, and the large picture beside them changes with the hour. Phones get each picture with its words. */
export default function Experiences() {
  const [active, setActive] = useState(0)
  return (
    <div className="grid gap-16 lg:grid-cols-[0.82fr_1.18fr]">
      <ol className="space-y-14 lg:space-y-0">
        {experiences.map((item, index) => <Moment key={item.title} item={item} index={index} active={index === active} onReach={setActive} />)}
      </ol>
      <div className="relative hidden lg:block">
        <div className="sticky top-[8vh] h-[84vh] overflow-hidden rounded-[1.75rem] shadow-soft bg-forest/5">
          {experiences.map((item, index) => (
            <motion.div key={item.title} aria-hidden={index !== active} className="absolute inset-0" initial={false}
              animate={{ opacity: index === active ? 1 : 0, scale: index === active ? 1 : 1.08 }} transition={{ duration: 0.9, ease: [0.22, 0.61, 0.36, 1] }}>
              {picture(item)}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
