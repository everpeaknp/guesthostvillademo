'use client'

import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion'
import { PEAK, RANGE_VIEW, rangeLine, roadLine } from '../data/lineArt.js'
import { PEN, useStill } from './Parallax.jsx'

// Each drawing takes key={still}: switching to reduced motion starts it afresh, already drawn, with no half-drawn styles left on it.
const pen = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }

/** How far a drawing that is wider than the screen may slide each way, as a share of its own width. */
function useSlack(ref) {
  const slack = useMotionValue(0)
  useEffect(() => {
    const measure = () => {
      const { offsetWidth: width, parentElement } = ref.current
      slack.set(Math.max(0, (width - parentElement.offsetWidth) / 2 / width))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [ref, slack])
  return slack
}
/** Slides the drawing so that `focus` (0 to 1 across it) is as near the middle of the screen as its edges allow. */
const slide = (focus, slack) => `${Math.max(-slack, Math.min(slack, 0.5 - focus)) * 100}%`

/** What lies below the villa: scrolling sweeps a pencil across the paper and Pokhara valley appears, drawn from /images/hero-ridge.jpg. */
export function ValleyScene({ children }) {
  const ref = useRef(null)
  const sheet = useRef(null)
  const still = useStill()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.9', 'end 0.75'] })
  const p = useSpring(scrollYProgress, PEN)
  const slack = useSlack(sheet)
  const x = useTransform([p, slack], ([v, s]) => slide(0.36 + 0.2 * v, s))
  const paper = useTransform(p, [0, 1], ['-20%', '100%'])
  const y = useTransform(p, [0, 1], ['-7%', '0%'])

  return (
    <section className="valley">
      <div ref={ref} className="relative flex justify-center overflow-hidden">
        <motion.div ref={sheet} key={`sheet-${still}`} style={still ? undefined : { x, y }} className="valley-sheet">
          <img src="/images/hero/valley-pencil.webp" width="2200" height="909" loading="lazy" alt="Pencil drawing of the pyramid building with Pokhara and its hills spread out below" className="block h-auto w-full" />
        </motion.div>
        {!still && <motion.div aria-hidden="true" style={{ x: paper }} className="valley-paper" />}
      </div>
      <div className="wrap relative text-center">{children}</div>
    </section>
  )
}

/** The range behind the villa. The view pans with the pen from Annapurna South and settles with Machhapuchhre in the middle. */
export function RangeLine() {
  const ref = useRef(null)
  const still = useStill()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 1', 'end 0.55'] })
  const p = useSpring(scrollYProgress, PEN)
  const pathLength = useTransform(p, [0, 0.75], [0, 1])
  const sheet = useRef(null)
  const slack = useSlack(sheet)
  const y = useTransform(p, [0, 1], ['34%', '0%'])
  const x = useTransform([p, slack], ([v, s]) => slide(PEAK * Math.min(1, Math.max(0, v) / 0.75), s))
  return (
    <div ref={ref} aria-hidden="true" className="flex justify-center overflow-x-clip">
      <motion.div key={`div-${still}`} ref={sheet} style={still ? { x: `${(0.5 - PEAK) * 100}%` } : { x, y }} className="w-[156vw] min-w-[72rem] shrink-0">
        <svg viewBox={RANGE_VIEW} className="block h-auto w-full overflow-visible">
          <motion.path key={`path-${still}`} d={rangeLine} {...pen} strokeWidth="1.8" style={still ? undefined : { pathLength }} />
        </svg>
      </motion.div>
    </div>
  )
}

/** The way up: the pen leaves the lake, takes the bends and stops at the villa. A gold dot travels at its tip. */
export function RoadScene({ from, to }) {
  const ref = useRef(null)
  const sheet = useRef(null)
  const path = useRef(null)
  const dot = useRef(null)
  const still = useStill()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.8', 'end 0.7'] })
  const p = useSpring(scrollYProgress, PEN)
  const slack = useSlack(sheet)
  const x = useTransform([p, slack], ([v, s]) => slide(0.18 + 0.7 * v, s))
  const pathLength = useTransform(p, [0, 1], [0.03, 1])
  const arrived = useTransform(p, [0.8, 0.95], [0, 1])
  const length = useRef(0)

  useMotionValueEvent(pathLength, 'change', (value) => {
    if (!path.current || !dot.current) return
    length.current ||= path.current.getTotalLength()
    const { x: cx, y: cy } = path.current.getPointAtLength(length.current * Math.min(1, value))
    dot.current.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)})`)
  })

  return (
    <div ref={ref} className="road">
      <motion.div key={`div-${still}`} ref={sheet} style={still ? undefined : { x }} className="road-sheet text-forest">
        <svg aria-hidden="true" viewBox="0 90 1600 540" className="block h-auto w-full overflow-visible">
          <motion.path key={`path-${still}`} ref={path} d={roadLine} {...pen} strokeWidth="2.5" style={still ? undefined : { pathLength }} />
          {!still && <g ref={dot} transform="translate(-60 588)"><circle r="9" fill="#E5A924" /></g>}
        </svg>
        <p className="absolute left-[21.2%] top-[97%] -translate-x-1/2 whitespace-nowrap text-base font-semibold">{from}</p>
        <motion.p key={`p-${still}`} style={still ? undefined : { opacity: arrived }} className="absolute left-[85.1%] top-[45%] -translate-x-1/2 whitespace-nowrap text-base font-semibold">{to}</motion.p>
      </motion.div>
    </div>
  )
}
