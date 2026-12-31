'use client'

import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import HeroBookingBar from './HeroBookingBar.jsx'
import { backendMediaUrl, useBackendData } from '../lib/backend.jsx'
import { useStill } from './Parallax.jsx'
import Weather from './Weather.jsx'

/*
 * The headline stands in the sky behind the roofs.
 * Layers, back to front: photo, drifting clouds, headline, the houses and trees cut out of the same photo, white mountain edge, booking bar.
 * Both photo layers are made from /images/hero-mist.jpg and must stay the same size, so they always line up.
 */
export default function Hero() {
  const heroContent = useBackendData()?.home?.hero
  const still = useStill()
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  // Scrolling away: the headline sinks behind the roofs while the view leans in slightly.
  const sink = useTransform(scrollYProgress, [0, 0.8], ['0%', '62%'])
  const lean = useTransform(scrollYProgress, [0, 1], [1, 1.07])
  const mask = `url(${backendMediaUrl(heroContent?.mountainMaskImage || '/images/mountain-edge.svg')})`

  return (
    <section ref={ref} id="home" data-hero className="hero relative z-10 isolate bg-white">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <motion.div style={still ? undefined : { scale: lean }} className="hero-plate">
          <img src="/images/hero/villa-dusk.webp" alt="G’Host Villa and its pyramid building above a valley filled with morning cloud" fetchPriority="high" className="absolute inset-0 h-full w-full" />
          <img src="/images/hero/villa-dusk.webp" alt="" className="hero-more hero-more-sky" />
          <img src="/images/hero/villa-dusk.webp" alt="" className="hero-more hero-more-ground" />
          <div aria-hidden="true" className="hero-clouds">
            <span className="hero-cloud hero-cloud-high" />
            <span className="hero-cloud hero-cloud-far" />
            <span className="hero-cloud hero-cloud-near" />
          </div>
          <motion.h1 style={still ? undefined : { y: sink }} className="hero-title" aria-label="Stay above the clouds">
            <span aria-hidden="true" className="hero-words">
              <span className="hero-word" style={{ '--i': 0 }}>Stay</span>
              <span className="hero-word hero-script" style={{ '--i': 1 }}>above</span>
              <span className="hero-word hero-small" style={{ '--i': 2 }}>the</span>
              <span className="hero-word hero-big" style={{ '--i': 3 }}>Clouds</span>
            </span>
          </motion.h1>
          <img src="/images/hero/villa-front.webp" alt="" className="hero-front" />
        </motion.div>
        <Weather />
        <div aria-hidden="true" className="hero-shade" />
        <div aria-hidden="true" className="hero-tone" />
        <div aria-hidden="true" className="hero-light" />
        <div aria-hidden="true" className="hero-grade" />
        <div
          aria-hidden="true"
          data-mountain-ridge
          className="pointer-events-none absolute inset-x-0 -bottom-px z-[1] h-24 w-full translate-y-10 sm:h-28 md:h-auto md:aspect-[1024/217] md:translate-y-[4.5rem] lg:translate-y-32"
          style={{
            backgroundColor: 'rgb(var(--c-ground))',
            WebkitMaskImage: mask,
            maskImage: mask,
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
            WebkitMaskPosition: 'center bottom',
            maskPosition: 'center bottom',
          }}
        />
      </div>

      <div className="hero-book absolute inset-x-0 z-[2] mx-auto w-full max-w-[1240px] px-5 sm:px-10 lg:px-16">
        <HeroBookingBar />
      </div>
    </section>
  )
}
