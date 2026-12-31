'use client'

import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

/** True for visitors who prefer reduced motion. False on the server, so the first render always matches. */
export function useStill() {
  const reduce = useReducedMotion()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted && !!reduce
}

// The pen: a little heavier, with no bounce, so a line never draws backwards on its own.
export const PEN = { stiffness: 240, damping: 28, mass: 0.6, restDelta: 0.0001, restSpeed: 0.0001 }

