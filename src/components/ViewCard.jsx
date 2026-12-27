'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Pause, Play } from 'lucide-react'
import { backendMediaUrl } from '../lib/backend.jsx'

/**
 * Portrait card for a moment of the day. Shows `image` until a `video` is given.
 * The video is only downloaded and played while the card is on screen.
 */
export default function ViewCard({ href, label, tag, title, image, video }) {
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

  const media = 'h-full w-full object-cover transition duration-700 group-hover:scale-105 motion-reduce:transform-none'

  return (
    <div className="relative">
      <Link href={href} aria-label={label} className="group block focus-visible:outline-forest">
        <div className="aspect-[9/16] overflow-hidden rounded-2xl bg-forest/5">
          {video ? (
            <video ref={ref} src={backendMediaUrl(video)} poster={backendMediaUrl(image)} muted loop playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} aria-hidden="true" className={media} />
          ) : (
            <img src={backendMediaUrl(image)} alt="" loading="lazy" className={media} />
          )}
        </div>
        <p className="mt-3 text-xs text-forest/55">{tag}</p>
        <h3 className="mt-1 text-sm font-semibold text-forest sm:text-base">{title}</h3>
      </Link>
      {video && (
        <button type="button" onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'} video: ${title}`} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white/85 text-forest transition hover:bg-white">
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        </button>
      )}
    </div>
  )
}
