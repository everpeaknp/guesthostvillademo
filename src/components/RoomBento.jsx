'use client'

import { useEffect, useRef } from 'react'
import { roomMedia } from '../data/roomMedia.js'
import { backendMediaUrl } from '../lib/backend.jsx'
import { useStill } from './Parallax.jsx'

export const isVideo = (src) => /\.(mp4|webm|mov)(\?|$)/i.test(src || '')

/** The three pictures or videos of a stay, as { src, poster?, alt? }. */
export function mediaOf(room) {
  const { left, top, bottom } = room.grid ?? {}
  const own = roomMedia[room.id] ?? []
  const spare = [room.image, ...(room.gallery ?? [])].filter(Boolean)
  return [left, top, bottom].map((set, i) => {
    const item = set?.src ? set : own[i] ?? spare[i] ?? spare[0]
    return typeof item === 'string' ? { src: item } : item
  }).filter((item) => item?.src)
}

/** Plays silently, only while it is on screen. Stands still for guests who prefer less motion. */
function SilentVideo({ src, poster, label, className }) {
  const ref = useRef(null)
  const still = useStill()
  useEffect(() => {
    const video = ref.current
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !still) video.play().catch(() => {})
      else video.pause()
    }, { threshold: 0.2 })
    observer.observe(video)
    return () => observer.disconnect()
  }, [src, still])
  return <video ref={ref} src={src} poster={poster} aria-label={label} muted loop playsInline preload="metadata" className={className} />
}

/** One big and two small pictures or videos. With onOpen, each one is a button. */
export default function RoomBento({ room, eager = false, onOpen, className = '' }) {
  return (
    <div className={`bento ${className}`}>
      {mediaOf(room).map((item, index) => {
        const label = item.alt || (index ? '' : room.alt || room.name)
        const fill = 'absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]'
        const media = isVideo(item.src)
          ? <SilentVideo src={backendMediaUrl(item.src)} poster={item.poster && backendMediaUrl(item.poster)} label={label || `Video of ${room.name}`} className={fill} />
          : <img src={backendMediaUrl(item.src)} alt={label} loading={eager ? 'eager' : 'lazy'} className={fill} />
        return onOpen
          ? <button key={index} type="button" onClick={() => onOpen(index)} aria-label={`Open ${isVideo(item.src) ? 'video' : 'photo'} ${index + 1} of ${room.name}`} className="bento-tile group">{media}</button>
          : <div key={index} className="bento-tile">{media}</div>
      })}
    </div>
  )
}
