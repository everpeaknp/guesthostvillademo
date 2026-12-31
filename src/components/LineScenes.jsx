'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion'
import { villaLine } from '../data/villaLine.js'
import { PEN, useStill } from './Parallax.jsx'

const START = 0.05 // the ground line is already there when the stage comes in

/** Keeps a point of a drawing (0 to 1 across it) near the middle of the screen when the drawing is wider than the screen. */
function useFollow(sheet) {
  const target = useMotionValue(0)
  const x = useSpring(target, { stiffness: 180, damping: 28 })
  const look = (share, now) => {
    const { offsetWidth: width, parentElement } = sheet.current
    const room = Math.max(0, (width - parentElement.offsetWidth) / 2)
    target.set(Math.max(-room, Math.min(room, (0.5 - share) * width)))
    if (now) x.jump(target.get())
  }
  return [x, look]
}

/**
 * What stands above Pokhara: the villa in one unbroken pen line, traced from /images/about-aerial.jpg.
 * Scrolling moves the pen; the finished drawing then holds still for a while and scrolls away with the page.
 * On phones the whole drawing fits the screen, and the pen draws it once, in one go, when it comes into view.
 */
export function VillaScene({ children }) {
  const runway = useRef(null)
  const sheet = useRef(null)
  const path = useRef(null)
  const dot = useRef(null)
  const length = useRef(0)
  const still = useStill()
  const { scrollYProgress } = useScroll({ target: runway, offset: ['start 0.75', 'end end'] })
  const p = useSpring(scrollYProgress, PEN)
  // 0 to 0.7 drawing, then nothing moves
  const [phone, setPhone] = useState(false)
  const onPhone = useRef(false)
  const once = useMotionValue(0) // phones: the same 0 to 0.7, run by time
  const seen = useInView(sheet, { once: true, amount: 0.5 })
  const at = useTransform(() => { const scrolled = p.get(), timed = once.get(); return onPhone.current ? timed : scrolled })
  const drawn = useTransform(at, [0, 0.7], [START, 1])
  const pen = useTransform(at, [0, 0.02, 0.67, 0.7], [0, 1, 1, 0])
  const [x, look] = useFollow(sheet)

  const follow = (share, now) => {
    if (!path.current || !dot.current) return
    length.current ||= path.current.getTotalLength()
    const point = path.current.getPointAtLength(length.current * Math.min(1, Math.max(0, share)))
    dot.current.setAttribute('transform', `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`)
    if (onPhone.current) return look(0.5, true)
    // Once the line runs out to the right, come back to rest on the pyramid house
    look(share > 0.93 || still ? 0.56 : (point.x + 260) / 1560, now)
  }
  useMotionValueEvent(drawn, 'change', (share) => follow(share))
  useEffect(() => {
    const small = window.matchMedia('(max-width: 767px)')
    const update = () => { onPhone.current = small.matches; setPhone(small.matches) }
    update()
    small.addEventListener('change', update)
    return () => small.removeEventListener('change', update)
  }, [])
  useEffect(() => { follow(drawn.get(), true) }, [still, phone])
  useEffect(() => {
    if (!phone || !seen || still) return
    const run = animate(once, 0.7, { duration: 3.2, ease: [0.45, 0.05, 0.35, 1] })
    return () => run.stop()
  }, [phone, seen, still])

  return (
    <div className="line-scene" data-still={still || undefined}>
      <div className="line-stage">
        <motion.div ref={sheet} style={{ x }} className="line-sheet">
          <svg viewBox="-260 360 1560 560" role="img" aria-label="One-line pen drawing of the main villa, the garden pavilion and the pyramid house among trees" className="block h-auto w-full overflow-visible text-forest">
            <motion.path key={`line-${still}`} ref={path} d={villaLine} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={still ? undefined : { pathLength: drawn }} />
            <motion.g ref={dot} style={{ opacity: still ? 0 : pen }}><circle r="5.5" className="fill-sun" /></motion.g>
          </svg>
        </motion.div>
      </div>
      <section ref={runway} className="line-runway"><div className="line-words"><div className="wrap text-center">{children}</div></div></section>
    </div>
  )
}
