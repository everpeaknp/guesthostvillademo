'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { backendMediaUrl, useBackendData } from '../lib/backend.jsx'
import { HILLS_VIEW, hillLine } from '../data/sarangkotHills.js'

/** True for visitors who prefer reduced motion. False on the server, so the first render always matches. */
export function useStill() {
  const reduce = useReducedMotion()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted && !!reduce
}

// One easing for everything that follows the scroll: it trails a little and settles softly.
export const GLIDE = { stiffness: 90, damping: 16, mass: 0.5, restDelta: 0.0001, restSpeed: 0.0001 }

function useGlide(options) {
  const { scrollYProgress } = useScroll(options)
  return useSpring(scrollYProgress, GLIDE)
}

/** Moves its children by `distance` px, up or down, while they cross the screen. */
export function Drift({ children, distance = 40, className = '' }) {
  const ref = useRef(null)
  const still = useStill()
  const progress = useGlide({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(progress, [0, 1], [distance, -distance])
  return <motion.div ref={ref} style={still ? undefined : { y }} className={className}>{children}</motion.div>
}

/** Tips up out of the page as it scrolls in. */
export function PopIn({ children, className = '', tilt = 16 }) {
  const ref = useRef(null)
  const still = useStill()
  const progress = useGlide({ target: ref, offset: ['start end', 'start 0.55'] })
  const scale = useTransform(progress, [0, 1], [0.84, 1])
  const rotateX = useTransform(progress, [0, 1], [tilt, 0])
  const y = useTransform(progress, [0, 1], [70, 0])
  return (
    <motion.div ref={ref} style={still ? undefined : { scale, rotateX, y, transformPerspective: 1100, transformOrigin: '50% 100%' }} className={className}>
      {children}
    </motion.div>
  )
}

/** Fills its (overflow-hidden, positioned) parent and slides slowly inside it, like a view through a window. */
export function WindowDrift({ children }) {
  const ref = useRef(null)
  const still = useStill()
  const progress = useGlide({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(progress, [0, 1], ['-7%', '7%'])
  return <motion.div ref={ref} style={still ? undefined : { y }} className="absolute inset-x-0 -top-[9%] h-[118%]">{children}</motion.div>
}

/**
 * White stretch of the page with the view from Sarangkot behind it, drawn as one unbroken line.
 * Scrolling draws it: along the snow peaks, back along the hills, out along the near ridge. The content passes over it.
 */
export function HillTrail({ children }) {
  const ref = useRef(null)
  const still = useStill()
  const progress = useGlide({ target: ref, offset: ['start 0.75', 'end 0.7'] })
  const pathLength = useTransform(progress, [0, 0.86], [0, 1])
  const opacity = useTransform(progress, [0.9, 1], [1, 0])
  const y = useTransform(progress, [0, 1], [50, -110])
  return (
    <div ref={ref} className="relative z-10 isolate bg-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden text-forest/25">
          <motion.svg style={still ? undefined : { y, opacity }} viewBox={`${HILLS_VIEW.x} 0 ${HILLS_VIEW.width} ${HILLS_VIEW.height}`} className="h-auto w-full min-w-[44rem] shrink-0 overflow-visible">
            <motion.path d={hillLine} fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" style={still ? undefined : { pathLength }} />
          </motion.svg>
        </div>
      </div>
      {children}
    </div>
  )
}

/** The hero's mountain cut-out, for the top edge of a section. Colour comes from the text colour. */
export function RidgeEdge({ className = '' }) {
  const backend = useBackendData()
  const mask = `url(${backendMediaUrl(backend?.home?.hero?.mountainMaskImage || '/images/mountain-edge.svg')})`
  // The drawing is 217 tall, but below 130 it is solid, so only the part above that is shown.
  const shape = { maskImage: mask, maskRepeat: 'no-repeat', maskPosition: 'center top', maskSize: '100% 167%' }
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-[calc(100%-1px)] h-20 bg-current md:h-auto md:aspect-[1024/130] ${className}`}
      style={{ ...shape, WebkitMaskImage: mask, WebkitMaskRepeat: 'no-repeat', WebkitMaskPosition: 'center top', WebkitMaskSize: '100% 167%' }}
    />
  )
}
