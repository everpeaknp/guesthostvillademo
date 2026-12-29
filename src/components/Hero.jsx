'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import HeroBookingBar from './HeroBookingBar.jsx'
import { backendMediaUrl, useBackendData } from '../lib/backend.jsx'

const heroMedia = [
  { type: 'video', src: '/videos/hero-ridge.mp4', poster: '/images/hero-ridge.jpg', position: '50% 50%' },
  { type: 'video', src: '/videos/hero-mist.mp4', poster: '/images/hero-mist.jpg', position: '50% 50%' },
  { type: 'video', src: '/videos/hero-rooftops.mp4', poster: '/images/hero-rooftops.jpg', position: '50% 50%' },
  { type: 'image', src: '/images/hero.webp', position: '52% 62%' },
  { type: 'image', src: '/images/day-aerial.webp', position: '50% 54%' },
  { type: 'image', src: '/images/garden.webp', position: '50% 52%' },
  { type: 'image', src: '/images/pyramid.webp', position: '50% 48%' },
]

const CURTAIN_COLS = 6

export default function Hero() {
  const backend = useBackendData()
  const heroContent = backend?.home?.hero
  const slides = heroContent?.slides?.length ? heroContent.slides : heroMedia
  const [heroIndex, setHeroIndex] = useState(0)
  const [introDone, setIntroDone] = useState(false)
  const [mounted, setMounted] = useState(false)
  const reducedMotion = useReducedMotion()
  const shouldReduceMotion = mounted && reducedMotion
  const dragStart = useRef(null)
  const videoRef = useRef(null)
  const sectionRef = useRef(null)
  // Scrolling away: the view sinks slowly, the words leave faster. The mountain edge stays put.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const mediaY = useTransform(scrollYProgress, [0, 1], ['0%', '22%'])
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -140])
  const contentScale = useTransform(scrollYProgress, [0, 1], [1, 0.92])
  const currentMedia = slides[heroIndex % slides.length]
  const nextSlide = useCallback(() => setHeroIndex((index) => (index + 1) % slides.length), [slides.length])
  const previousSlide = useCallback(() => setHeroIndex((index) => (index - 1 + slides.length) % slides.length), [slides.length])

  // Keep the server and first client render identical for reduced-motion users.
  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    if (heroIndex >= slides.length) setHeroIndex(0)
  }, [heroIndex, slides.length])

  useEffect(() => {
    if (shouldReduceMotion || currentMedia.type === 'video') return undefined

    let interval
    const start = () => {
      clearInterval(interval)
      interval = setInterval(nextSlide, 3000)
    }
    const handleVisibility = () => {
      if (document.hidden) clearInterval(interval)
      else start()
    }

    start()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [currentMedia.type, nextSlide, shouldReduceMotion])

  useEffect(() => {
    if (currentMedia.type !== 'video') return
    if (shouldReduceMotion) videoRef.current?.pause()
    else videoRef.current?.play().catch(() => {})
  }, [currentMedia.type, heroIndex, shouldReduceMotion])

  const handlePointerUp = (event) => {
    if (dragStart.current === null) return
    const distance = event.clientX - dragStart.current
    dragStart.current = null
    if (Math.abs(distance) < 48) return
    if (distance < 0) nextSlide()
    else previousSlide()
  }

  return (
    <section ref={sectionRef} id="home" data-hero onPointerDown={(event) => { dragStart.current = event.clientX }} onPointerUp={handlePointerUp} onPointerCancel={() => { dragStart.current = null }}
      className="hero-stay relative z-10 isolate flex cursor-grab items-center bg-forest-dark active:cursor-grabbing">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 isolate overflow-hidden">
        <motion.div style={shouldReduceMotion ? undefined : { y: mediaY }} className="absolute inset-0 -z-20">
        <AnimatePresence initial={false}>
          {currentMedia.type === 'video' ? (
            <motion.video ref={videoRef} key={currentMedia.src} src={backendMediaUrl(currentMedia.src)} poster={backendMediaUrl(currentMedia.poster)} autoPlay={!shouldReduceMotion} muted playsInline preload="auto" onEnded={nextSlide} initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: 'easeInOut' }} className="absolute inset-0 -z-20 h-full w-full object-cover" style={{ objectPosition: currentMedia.position }} />
          ) : (
            <motion.img key={currentMedia.src} src={backendMediaUrl(currentMedia.src)} alt="" aria-hidden="true" fetchPriority="high" initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: 'easeInOut' }} className="absolute inset-0 -z-20 h-full w-full object-cover" style={{ objectPosition: currentMedia.position }} />
          )}
        </AnimatePresence>
        </motion.div>
        {/* soft green gradient + a whisper of warm tint */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-dark/95 via-forest-dark/40 to-forest-dark/5" />
        <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/35 to-transparent" />
        <div className="absolute inset-0 -z-10 bg-sun/[0.06]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-dark/45 via-transparent to-transparent" />
        <div
          aria-hidden="true"
          data-mountain-ridge
          className="pointer-events-none absolute inset-x-0 -bottom-px z-[1] h-24 w-full translate-y-10 sm:h-28 md:h-auto md:aspect-[1024/217] md:translate-y-28 lg:translate-y-32"
          style={{
            backgroundColor: '#FFFFFF',
            WebkitMaskImage: `url(${backendMediaUrl(heroContent?.mountainMaskImage || '/images/mountain-edge.svg')})`,
            maskImage: `url(${backendMediaUrl(heroContent?.mountainMaskImage || '/images/mountain-edge.svg')})`,
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
            WebkitMaskPosition: 'center bottom',
            maskPosition: 'center bottom',
          }}
        />
      </div>

      <div className="hero-stay-content relative z-[2] mx-auto w-full max-w-[1240px] px-5 text-center sm:px-10 lg:px-16">
          <motion.div style={shouldReduceMotion ? undefined : { y: contentY, scale: contentScale }} className="hero-stay-stack mx-auto w-full max-w-5xl">
            <motion.h1
              className="hero-stay-title mx-auto max-w-[1000px] font-display font-semibold text-white"
              style={{ letterSpacing: '-0.045em' }}
            >
              A private stay experience in the heart of nature
            </motion.h1>
            <p className="text-sm font-medium tracking-[0.08em] text-white/85 sm:text-base">{heroContent?.bookingPrompt || 'Choose your option.'}</p>
            <div className="w-full" onPointerDown={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()}>
              <HeroBookingBar />
            </div>
          </motion.div>
      </div>

      {!shouldReduceMotion && !introDone && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5] grid grid-cols-6 overflow-hidden"
        >
          {Array.from({ length: CURTAIN_COLS }, (_, i) => (
            <motion.div
              key={i}
              initial={{ y: '0%' }}
              animate={{ y: '100%' }}
              transition={{
                duration: 0.85,
                delay: 0.08 + i * 0.07,
                ease: [0.76, 0, 0.24, 1],
              }}
              onAnimationComplete={i === CURTAIN_COLS - 1 ? () => setIntroDone(true) : undefined}
              className="h-full w-full bg-white"
              style={{ willChange: 'transform' }}
            />
          ))}
        </div>
      )}
    </section>
  )
}
