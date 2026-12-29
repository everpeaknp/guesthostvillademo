'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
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
 * The page behind the content, with the view from Sarangkot drawn on it as one unbroken line.
 * Scrolling draws the line along the snow peaks, back along the hills and out along the near ridge.
 * The ground fades from white to sage for `mist` and back to white after it, and the line changes colour with it.
 */
export function HillGround({ head, mist, tail }) {
  const headRef = useRef(null)
  const mistRef = useRef(null)
  const tailRef = useRef(null)
  const still = useStill()
  const drawHead = useGlide({ target: headRef, offset: ['start 0.75', 'end 0.85'] })
  const drawTail = useGlide({ target: tailRef, offset: ['start 0.75', 'end 0.7'] })
  const arrive = useGlide({ target: mistRef, offset: ['start 1', 'start 0.6'] })
  const leave = useGlide({ target: mistRef, offset: ['end 0.85', 'end 0.4'] })
  const { scrollYProgress: swap } = useScroll({ target: mistRef, offset: ['end 1.25', 'end 0.85'] })

  const sage = useTransform([arrive, leave], ([a, b]) => Math.max(0, Math.min(1, a) - Math.max(0, b)))
  const stroke = useTransform(sage, [0, 1], ['rgba(31,61,43,0.25)', 'rgba(255,255,255,0.6)'])
  // Text turns white only once the ground is dark enough to read it on.
  const text = useTransform(sage, [0.68, 0.78], ['#1F3D2B', '#FFFFFF'])

  // The line starts over for the last stretch; the change happens while the photos cover it.
  const draw = useTransform([drawHead, drawTail, swap], ([a, b, s]) => (s < 0.5 ? a : b))
  const pathLength = useTransform(draw, [0, 0.92], [0, 1])
  const y = useTransform(draw, [0, 1], [50, -60])
  const opacity = useTransform([swap, drawTail], ([s, b]) => Math.abs(s - 0.5) * 2 * Math.min(1, Math.max(0, (1 - b) * 10)))

  return (
    <div className="relative z-10 -mt-0.5 isolate bg-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden">
          <motion.div style={{ opacity: sage }} className="mist absolute inset-0" />
          <motion.svg style={still ? { color: stroke } : { color: stroke, y, opacity }} viewBox={`${HILLS_VIEW.x} 0 ${HILLS_VIEW.width} ${HILLS_VIEW.height}`} className="relative h-auto w-full min-w-[44rem] shrink-0 overflow-visible">
            <motion.path d={hillLine} fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" style={still ? undefined : { pathLength }} />
          </motion.svg>
        </div>
      </div>
      <div ref={headRef}>{head}</div>
      <motion.div ref={mistRef} style={{ color: text }}>{mist}</motion.div>
      <div ref={tailRef}>{tail}</div>
    </div>
  )
}
