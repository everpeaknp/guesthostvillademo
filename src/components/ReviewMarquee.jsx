'use client'

import { useState } from 'react'
import { Pause, Play } from 'lucide-react'

/** Guest reviews passing slowly by. It stops under the pointer or keyboard, and has its own pause button. */
export default function ReviewMarquee({ reviews }) {
  const [paused, setPaused] = useState(false)
  // Repeated so one set is wider than any screen; the second set makes the loop join up.
  const set = reviews.length < 6 ? [...reviews, ...reviews] : reviews
  const list = (copy) => set.map((review, index) => (
    <li key={`${copy}-${review.name}-${index}`} aria-hidden={copy > 0 || index >= reviews.length || undefined}
      className={`${copy > 0 || index >= reviews.length ? 'marquee-copy' : ''} mr-5 flex w-[19rem] shrink-0 flex-col justify-between rounded-[1.75rem] border border-forest/10 bg-white p-7 shadow-soft sm:w-[28rem] sm:p-9`}>
      <blockquote className="font-display text-xl leading-[1.3] text-forest sm:text-2xl">{review.text}</blockquote>
      <p className="mt-6 text-base text-forest/70"><span className="font-semibold text-forest">{review.name}</span>, {review.country}</p>
    </li>
  ))
  return (
    <>
      <div className="marquee" data-paused={paused || undefined}>
        <ul className="marquee-track">{list(0)}{list(1)}</ul>
      </div>
      <div className="wrap mt-6 flex justify-end">
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Play the moving reviews' : 'Pause the moving reviews'} className="marquee-toggle grid h-12 w-12 place-items-center rounded-full border border-forest/20 text-forest hover:border-forest">
          {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </>
  )
}
