'use client'

import { useEffect, useRef } from 'react'
import { useSeason } from '../lib/season.js'
import { useStill } from './Parallax.jsx'

// Rain in the monsoon, a few rhododendron petals in spring, a few leaves in autumn. Winter only has its mist.
const kinds = {
  monsoon: { every: 7, max: 200 },
  spring: { every: 60, max: 24, colors: ['#F4A9B8', '#E8738C', '#FBD3DB'] },
  autumn: { every: 70, max: 20, colors: ['#E08A2B', '#B9551C', '#D9A441'] },
}

/** What falls in front of the hero in the chosen season. It stops while the hero is off screen. */
export default function Weather() {
  const ref = useRef(null)
  const season = useSeason()
  const still = useStill()
  const kind = still ? null : kinds[season]

  useEffect(() => {
    if (!kind) return undefined
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let frame = 0
    let last = 0
    let items = []
    const make = (anywhere) => {
      const near = Math.random()
      return {
        near, x: Math.random() * canvas.width * 1.15, y: anywhere ? Math.random() * canvas.height : -30, turn: Math.random() * 6.3,
        spin: (Math.random() - 0.5) * 1.6, phase: Math.random() * 6.3, color: kind.colors?.[Math.floor(Math.random() * kind.colors.length)],
      }
    }
    const size = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
      items = Array.from({ length: Math.min(kind.max, Math.round(canvas.width / kind.every)) }, () => make(true))
    }
    const draw = (now) => {
      const seconds = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      items.forEach((item, index) => {
        if (item.y > canvas.height + 30) items[index] = item = make(false)
        if (!kind.colors) {
          const speed = 620 + item.near * 620
          const length = 10 + item.near * 20
          item.y += speed * seconds
          item.x -= speed * seconds * 0.1
          ctx.strokeStyle = `rgba(236, 243, 245, ${0.1 + item.near * 0.24})`
          ctx.beginPath()
          ctx.moveTo(item.x, item.y)
          ctx.lineTo(item.x - length * 0.1, item.y + length)
          ctx.stroke()
          return
        }
        // Petals and leaves sway down and show their edge as they turn.
        const r = 4 + item.near * 6
        item.y += (22 + item.near * 34) * seconds
        item.x += (Math.sin(now / 1100 + item.phase) * 26 - 12) * seconds
        item.turn += item.spin * seconds
        ctx.save()
        ctx.translate(item.x, item.y)
        ctx.rotate(item.turn)
        ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(now / 900 + item.phase)))
        ctx.globalAlpha = 0.55 + item.near * 0.4
        ctx.fillStyle = item.color
        ctx.beginPath()
        ctx.moveTo(-r, 0)
        ctx.quadraticCurveTo(-r * 0.1, -r * 0.95, r, 0)
        ctx.quadraticCurveTo(-r * 0.1, r * 0.95, -r, 0)
        ctx.fill()
        ctx.restore()
      })
      frame = requestAnimationFrame(draw)
    }
    size()
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      last = 0
      if (entry.isIntersecting) frame = requestAnimationFrame(draw)
    })
    observer.observe(canvas)
    window.addEventListener('resize', size)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', size)
    }
  }, [kind])

  return kind ? <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" /> : null
}
