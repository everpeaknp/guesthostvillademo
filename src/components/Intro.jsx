'use client'

import { useEffect, useState } from 'react'
import { logoLine } from '../data/logoLine.js'

/**
 * The opening of the home page: one pen line draws the logo among clouds, then the clouds part and the villa is there.
 * All movement is CSS (see .intro in globals.css), so it never waits for JavaScript. A tap, a key or a scroll skips it.
 */
export default function Intro() {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    if (root.dataset.intro) { setDone(true); return }
    const skip = () => { root.dataset.intro ||= 'skip' }
    const events = ['pointerdown', 'wheel', 'touchmove', 'keydown']
    events.forEach((name) => window.addEventListener(name, skip, { passive: true }))
    // Everything in the hero has arrived by then.
    const timer = setTimeout(() => { root.dataset.intro = 'seen'; setDone(true) }, 5200)
    return () => {
      clearTimeout(timer)
      root.dataset.intro = 'seen'
      events.forEach((name) => window.removeEventListener(name, skip))
    }
  }, [])
  if (done) return null
  return (
    <div aria-hidden="true" className="intro">
      <div className="intro-sky" />
      {[1, 2, 3, 4].map((n) => <span key={n} className={`intro-cloud intro-cloud-${n}`} />)}
      <div className="intro-logo">
        <svg viewBox="-12 -12 1024 726" className="block h-auto w-full overflow-visible">
          <circle cx="336" cy="338" r="330" className="intro-sun" />
          <path d={logoLine} pathLength="1" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" className="intro-line" />
        </svg>
        <p className="intro-name">G&apos;Host Villa</p>
      </div>
      {[5, 6].map((n) => <span key={n} className={`intro-cloud intro-cloud-${n}`} />)}
    </div>
  )
}
