'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { backendMediaUrl } from '../lib/backend.jsx'
import { WindowDrift } from './Parallax.jsx'

/**
 * Photo card in any `shape`; the photo slides inside its frame as the page moves. Shows `image` until a `video` is given.
 * The video is only downloaded and played while the card is on screen.
 */
export default function ViewCard({ onOpen, title, image, position, video, shape = 'aspect-[4/3]' }) {
  const ref = useRef(null)
  const stopped = useRef(false) // the guest pressed pause
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) el.pause()
      else if (!reduce && !stopped.current) el.play().catch(() => {})
    }, { threshold: 0.5 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [video])

  const toggle = () => {
    const el = ref.current
    stopped.current = !el.paused
    if (el.paused) el.play().catch(() => {})
    else el.pause()
  }

  const media = 'h-full w-full object-cover transition duration-1000 group-hover:scale-[1.04] motion-reduce:transform-none'

  return (
    <div className="relative">
      <button type="button" onClick={onOpen} aria-label={`Open photo: ${title}`} className="group block w-full rounded-[1.75rem] text-left focus-visible:outline-current">
        <div className={`relative overflow-hidden rounded-[1.75rem] bg-forest/5 ${shape}`}>
          <WindowDrift>
          {video ? (
            <video ref={ref} src={backendMediaUrl(video)} poster={backendMediaUrl(image)} muted loop playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} aria-hidden="true" className={media} />
          ) : (
            <img src={backendMediaUrl(image)} alt="" loading="lazy" style={{ objectPosition: position }} className={media} />
          )}
          </WindowDrift>
        </div>
        <h3 className="mt-4 text-2xl leading-tight">{title}</h3>
      </button>
      {video && (
        <button type="button" onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'} video: ${title}`} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white/85 text-forest transition hover:bg-white">
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        </button>
      )}
    </div>
  )
}
