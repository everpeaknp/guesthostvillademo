'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'

/** True for visitors who prefer reduced motion. False on the server, so the first render always matches. */
export function useStill() {
  const reduce = useReducedMotion()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted && !!reduce
}

// The pen: a little heavier, with no bounce, so a line never draws backwards on its own.
export const PEN = { stiffness: 70, damping: 24, mass: 0.6, restDelta: 0.0001, restSpeed: 0.0001 }

/** Fills its (overflow-hidden, positioned) frame and slides slowly inside it, like a view through a window. The frame itself stays put. */
export function WindowDrift({ children }) {
  const ref = useRef(null)
  const still = useStill()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-7%', '7%'])
  return <motion.div ref={ref} style={still ? undefined : { y }} className="absolute inset-x-0 -top-[9%] h-[118%]">{children}</motion.div>
}

/** The page behind the content: white, fading to dusk green for `mist` and back to white after it. */
export function DuskGround({ head, mist, tail }) {
  const mistRef = useRef(null)
  const { scrollYProgress: arrive } = useScroll({ target: mistRef, offset: ['start 0.75', 'start 0.3'] })
  const { scrollYProgress: leave } = useScroll({ target: mistRef, offset: ['end 1.05', 'end 0.7'] })
  // Tied straight to the scroll, with no spring, so text never waits on the wrong colour.
  const dusk = useTransform([arrive, leave], ([a, b]) => Math.max(0, a - b))
  // Text turns white only once the ground is dark enough to read it on.
  const color = useTransform(dusk, [0.68, 0.78], ['#1F3D2B', '#FFFFFF'])

  return (
    <div className="relative z-10 -mt-0.5 isolate bg-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <motion.div style={{ opacity: dusk }} className="mist sticky top-0 h-[100svh]" />
      </div>
      {head}
      <motion.div ref={mistRef} style={{ color }}>{mist}</motion.div>
      {tail}
    </div>
  )
}
