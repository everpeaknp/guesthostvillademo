'use client'

import { useEffect, useRef } from 'react'
import { easeInOut, motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion'
import { Button } from './ui.jsx'
import { GLIDE, useStill } from './Parallax.jsx'
import { SCREENS, clipTime, curve, tiltTall, tiltWide, zoomIn } from '../data/flightPath.js'
import { TALL, WIDE } from '../data/flightFrames.js'

/*
 * One flight over the villa, played by scrolling.
 * 1. The view is cut into layers (sky, title, snow peaks, hills, villa) that slide into place.
 * 2. In place, they match the first drone still exactly and dissolve into it.
 * The layers and the stills sit in the same moving frame, so the camera glides on through the change.
 */
const PORTRAIT = '(max-aspect-ratio: 1/1)'
const HANDOFF = [1.95, 2.3]
const PEAK = 0.706 // where Machhapuchhre stands in the picture, from the left
const snowGrow = curve([0.2, 2], [1.05, 1])
const hillsRise = curve([0.2, 2], [16, 0])
const frontGrow = curve([0.5, 2], [1.32, 1])
const wordRise = curve([0.4, 1.2, 1.45, 2.15], [75, 0, -4, -150])
const layersFade = curve(HANDOFF, [1, 0])

/** Draws the drone stills on a canvas. In-between moments are a mix of two stills, so slow scrolling stays fluid. */
function createFilm(canvas, { folder, width, height, times, tops }) {
  const context = canvas.getContext('2d')
  const last = times.length - 1
  const blobs = [], images = new Map(), decoding = new Set()
  const abort = new AbortController()
  let want = 0, shown = -1, movedAt = 0, frame = 0
  canvas.width = width
  canvas.height = height

  const decode = async (i) => {
    if (!blobs[i] || images.has(i) || decoding.has(i)) return
    decoding.add(i)
    try {
      const image = await createImageBitmap(blobs[i])
      if (abort.signal.aborted) image.close()
      else { images.set(i, image); shown = -1; wake() }
    } catch { blobs[i] = undefined } finally { decoding.delete(i) }
  }
  const nearest = (list, i) => {
    for (let d = 0; d <= last; d++) {
      if (list(i - d)) return i - d
      if (list(i + d)) return i + d
    }
    return -1
  }
  const put = (i, alpha) => {
    context.globalAlpha = alpha
    context.drawImage(images.get(i), 0, tops ? tops[i] : 0)
  }
  const tick = () => {
    frame = 0
    const settled = performance.now() - movedAt > 140
    // Once the page rests, settle on one still, so nothing stays doubled.
    let at = want
    if (settled) {
      const from = shown < 0 ? want : shown, to = Math.round(want)
      at = Math.abs(to - from) < 0.02 ? to : from + (to - from) * 0.16
    }
    const a = Math.min(last, Math.floor(at)), mix = at - a
    for (const i of [a, a + 1, a - 1, a + 2, a - 2, a + 3, a - 3, a + 4]) if (i >= 0 && i <= last) decode(i)
    for (const [i, image] of images) if (Math.abs(i - a) > 6 && images.size > 9) { image.close(); images.delete(i) }
    if (at !== shown) {
      if (images.has(a) && (mix < 0.01 || images.has(a + 1))) {
        put(a, 1)
        if (mix >= 0.01) put(a + 1, mix)
      } else {
        const i = nearest((n) => images.has(n), Math.round(at))
        if (i >= 0) put(i, 1)
        const loaded = nearest((n) => blobs[n], Math.round(at))
        if (loaded >= 0) decode(loaded)
      }
      shown = at
    }
    if (!settled || shown !== Math.round(want)) wake()
  }
  const wake = () => { if (!frame && !abort.signal.aborted) frame = requestAnimationFrame(tick) }

  // Every fourth still first: the whole flight works early, then it gets finer (not on data saver).
  const queue = [...new Set((navigator.connection?.saveData ? [4] : [4, 2, 1]).flatMap((step) => times.map((_, i) => i).filter((i) => i % step === 0 || i === last)))]
  const load = async () => {
    while (queue.length && !abort.signal.aborted) {
      const i = queue.shift()
      try {
        const response = await fetch(`/images/scroll/${folder}/${i}.avif`, { signal: abort.signal })
        if (response.ok) blobs[i] = await response.blob()
      } catch { /* a missing still is covered by its neighbours */ }
      if (Math.abs(i - want) < 6) { shown = -1; wake() }
    }
  }
  for (let i = 0; i < 6; i++) load()

  return {
    draw(seconds) {
      let i = 0
      while (i < last - 1 && seconds > times[i + 1]) i++
      want = Math.min(last, i + Math.max(0, seconds - times[i]) / (times[i + 1] - times[i]))
      movedAt = performance.now()
      wake()
    },
    destroy() {
      abort.abort()
      cancelAnimationFrame(frame)
      images.forEach((image) => image.close())
      images.clear()
    },
  }
}

const SOFT = { ease: easeInOut }

function Caption({ u, still, window: [a, b, c, d], className = '', children }) {
  const opacity = useTransform(u, [a, b, c, d], [0, 1, 1, 0], SOFT)
  const y = useTransform(u, [a, b, c, d], [60, 0, 0, -60], SOFT)
  const visibility = useTransform(opacity, (value) => (value > 0.01 ? 'visible' : 'hidden'))
  return <motion.div style={still ? undefined : { opacity, y, visibility }} className={`flight-caption ${className}`}>{children}</motion.div>
}

export default function FlightStory() {
  const sectionRef = useRef(null)
  const canvasRef = useRef(null)
  const plateRef = useRef(null)
  const film = useRef(null)
  const still = useStill()
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end end'] })
  const u = useTransform(useSpring(scrollYProgress, GLIDE), (value) => value * SCREENS)
  const time = useTransform(u, clipTime)

  const camera = useTransform(u, zoomIn)
  const plate = useMotionValue({ width: 0, zoom: 1, tall: false })
  const scaleAt = (c, { zoom }) => 1 + (zoom - 1) * c
  const xAt = (c, size) => (0.5 - PEAK) * size.width * scaleAt(c, size) * c
  const cameraScale = useTransform([camera, plate], ([c, size]) => scaleAt(still ? 1 : c, size))
  const cameraX = useTransform([camera, plate], ([c, size]) => xAt(still ? 1 : c, size))

  // Just enough zoom for the picture to still reach the right edge with the peak centred.
  useEffect(() => {
    const measure = () => {
      const el = plateRef.current
      const width = el.offsetWidth
      const zoom = Math.max(1, el.parentElement.offsetWidth / (2 * (1 - PEAK) * width))
      el.style.setProperty('--flight-zoom', zoom)
      plate.set({ width, zoom, tall: window.matchMedia(PORTRAIT).matches })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [plate])

  const clipPath = useTransform(scrollYProgress, [0.15 / SCREENS, 1 / SCREENS], ['inset(12% 9% 0% 9% round 36px)', 'inset(0% 0% 0% 0% round 0px)'])
  const tilt = useTransform([u, plate], ([value, { tall }]) => `${(tall ? tiltTall : tiltWide)(value) * 100}%`)
  // As the film scrolls away, it dissolves into the white page from the bottom up.
  const { scrollYProgress: leaving } = useScroll({ target: sectionRef, offset: ['end 1.2', 'end 0.2'] })
  const dissolve = useTransform(leaving, [0, 1], ['0%', '-100%'])
  const layers = useTransform(u, layersFade)
  const layersVisibility = useTransform(layers, (value) => (value > 0 ? 'visible' : 'hidden'))
  const wordY = useTransform(u, (value) => `${wordRise(value)}%`)
  const snowScale = useTransform(u, snowGrow)
  const hillsY = useTransform(u, (value) => `${hillsRise(value)}%`)
  const frontScale = useTransform(u, frontGrow)

  useMotionValueEvent(time, 'change', (value) => film.current?.draw(value))

  useEffect(() => {
    if (still || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const shape = window.matchMedia(PORTRAIT)
    const load = () => {
      film.current?.destroy()
      film.current = createFilm(canvasRef.current, shape.matches ? TALL : WIDE)
      film.current.draw(time.get())
    }
    // Turning a phone or tablet needs the other cut of the film.
    const onTurn = () => { if (film.current) load() }
    shape.addEventListener('change', onTurn)
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      load()
    }, { rootMargin: '150% 0px' })
    observer.observe(sectionRef.current)
    return () => {
      shape.removeEventListener('change', onTurn)
      observer.disconnect()
      film.current?.destroy()
      film.current = null
    }
  }, [still, time])

  const live = (style) => (still ? undefined : style)

  return (
    <section ref={sectionRef} aria-label="The view from Sarangkot" className="flight">
      <motion.div style={live({ clipPath })} className="flight-stage">
        <motion.div ref={plateRef} style={{ x: cameraX, scale: cameraScale }} className="flight-plate">
          <motion.div style={live({ y: tilt })} className="absolute inset-0">
            <canvas ref={canvasRef} aria-hidden="true" className="flight-film" />
            <motion.div style={live({ opacity: layers, visibility: layersVisibility })} className="absolute inset-0">
              <div className="flight-sky" />
              <div className="flight-word">
                <motion.h2 style={live({ y: wordY })} className="font-display">Pokhara</motion.h2>
              </div>
              <motion.img style={live({ scale: snowScale })} src="/images/scroll/snow.webp" alt="Machhapuchhre and the snow peaks of the Annapurna range" loading="lazy" className="flight-layer flight-snow" />
              <motion.img style={live({ y: hillsY })} src="/images/scroll/hills.webp" alt="" loading="lazy" className="flight-layer flight-hills" />
              <motion.picture style={live({ scale: frontScale })} className="flight-layer flight-front">
                <source media="(max-aspect-ratio: 1/1)" srcSet="/images/scroll/front-tall.webp" />
                <img src="/images/scroll/front.webp" alt="G'Host Villa among the trees above Pokhara" loading="lazy" className="w-full" />
              </motion.picture>
            </motion.div>
          </motion.div>
        </motion.div>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

        <Caption u={u} still={still} window={[1.05, 1.35, 1.85, 2.3]} className="flight-only">
          <p className="text-lg font-medium md:text-2xl">Machhapuchhre and the Annapurnas, seen from Sarangkot.</p>
        </Caption>
        <Caption u={u} still={still} window={[3.5, 4.05, 8, 9]} className="md:left-auto md:w-[31%]">
          <h3 className="font-display text-4xl font-semibold leading-none tracking-[-0.04em] md:text-5xl xl:text-7xl">This is where you stay.</h3>
          <Button href="/rooms" className="mt-6">Choose your room</Button>
        </Caption>
        <motion.div aria-hidden="true" style={{ y: still ? '-20%' : dissolve }} className="flight-dissolve" />
      </motion.div>
    </section>
  )
}
