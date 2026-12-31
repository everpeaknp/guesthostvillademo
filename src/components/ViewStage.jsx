'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Images, Pause, Play } from 'lucide-react'
import { backendMediaUrl } from '../lib/backend.jsx'
import { useStill } from './Parallax.jsx'

/**
 * One full-width window onto the place. The names under the heading change what is seen through it.
 * Each view is { name, image, alt, position, video?, seasonal? }. A seasonal view shows the picture of the chosen season instead of its video. A video only loads and plays while its view is chosen and on screen.
 */
export default function ViewStage({ title, views, photoCount, onOpen }) {
  const ref = useRef(null)
  const videos = useRef([])
  const still = useStill()
  const [active, setActive] = useState(0)
  const [onScreen, setOnScreen] = useState(false)
  const [stopped, setStopped] = useState(false) // the guest pressed pause
  const view = views[active]
  const paused = stopped || still

  // The window opens to the edges of the screen as it arrives.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'start 0.15'] })
  const clipPath = useTransform(scrollYProgress, (p) => `inset(0 ${((1 - p) * 7).toFixed(2)}% round ${((1 - p) * 40).toFixed(1)}px)`)

  // The view slides behind the window. Once the window fills the screen the top of the picture is in place, so the peak clears the menu bar.
  const { scrollYProgress: pass } = useScroll({ target: ref, offset: ['start end', 'start start', 'end start'] })
  const y = useTransform(pass, [0, 0.5, 1], ['-11%', '0%', '11%'])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.3 })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    videos.current.forEach((video, index) => {
      if (!video) return
      if (index === active && onScreen && !paused) video.play().catch(() => {})
      else video.pause()
    })
  }, [active, onScreen, paused])

  return (
    <section id="gallery" ref={ref} aria-label={title}>
      <motion.div style={still ? undefined : { clipPath }} className="view-stage">
        {views.map((item, index) => (
          <div key={item.name} aria-hidden={index !== active} className="view-layer" data-active={index === active || undefined}>
            <motion.div style={still ? undefined : { y }} className="absolute inset-x-0 top-0 h-[113%]">
              {item.video && <img src={backendMediaUrl(item.image)} alt="" loading="lazy" style={{ objectPosition: item.position }} className={`${item.seasonal ? 'season-view' : 'hidden'} absolute inset-0 z-[1] h-full w-full object-cover`} />}
              {item.video ? (
                <video ref={(el) => { videos.current[index] = el }} src={backendMediaUrl(item.video)} poster={backendMediaUrl(item.image)} aria-label={item.alt} muted loop playsInline preload="none" style={{ objectPosition: item.position }} className="h-full w-full object-cover" />
              ) : (
                <img src={backendMediaUrl(item.image)} alt={item.alt} loading="lazy" style={{ objectPosition: item.position }} className="h-full w-full object-cover" />
              )}
            </motion.div>
          </div>
        ))}
        <div aria-hidden="true" className="view-shade" />
        <div className="wrap relative z-[3] pb-24 text-white">
          <h2 className="font-display type-air">{title}</h2>
          <div className="mt-7 flex flex-col gap-6 md:mt-10 md:flex-row md:items-center md:justify-between">
            {views.length > 1 && (<div role="group" aria-label="Choose a view" className="flex flex-wrap gap-x-8 gap-y-1 md:gap-x-10">
              {views.map((item, index) => (
                <button key={item.name} type="button" aria-pressed={index === active} onClick={() => setActive(index)} className="view-name">{item.name}</button>
              ))}
            </div>)}
            <div className="flex shrink-0 items-center gap-3">
              <button type="button" onClick={onOpen(active)} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-white px-6 text-[0.95rem] font-semibold text-forest transition-colors hover:bg-sun">
                <Images className="h-4 w-4" aria-hidden="true" /> See all {photoCount} photos
              </button>
              {view.video && !still && (
                <button type="button" onClick={() => setStopped(!stopped)} aria-label={`${stopped ? 'Play' : 'Pause'} video: ${view.name}`} className={`${view.seasonal ? 'season-hide' : ''} grid h-12 w-12 place-items-center rounded-full bg-white text-forest transition-colors hover:bg-sun`}>
                  {stopped ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
