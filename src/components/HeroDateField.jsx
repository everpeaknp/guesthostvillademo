'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, X } from 'lucide-react'
import DateRangePicker from './DateRangePicker.jsx'
import { fmtDate } from '../lib/booking.js'

export default function HeroDateField({ mode, active, setActive, checkIn, checkOut, onChange }) {
  const trigger = useRef(null)
  const panel = useRef(null)
  const [position, setPosition] = useState(null)
  const open = active === mode
  const value = mode === 'in' ? checkIn : checkOut
  const title = mode === 'in' ? 'Choose your check-in' : checkIn ? 'Choose your check-out' : 'Choose your check-in first'

  useEffect(() => {
    if (!open) { setPosition(null); return }
    const place = () => {
      const box = trigger.current.getBoundingClientRect()
      const width = Math.min(360, window.innerWidth - 32)
      const below = box.bottom + 10
      const top = window.innerWidth < 640
        ? Math.max(16, Math.min(below, window.innerHeight - 556))
        : below
      setPosition({
        left: Math.max(16,Math.min(box.left,window.innerWidth-width-16)),
        top,
        width,
        maxHeight: Math.max(0,window.innerHeight-top-16),
      })
    }
    const outside = (event) => {
      if (!panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) setActive(null)
    }
    const key = (event) => {
      if (event.key === 'Escape') { setActive(null); trigger.current?.focus() }
      if (event.key === 'Tab') {
        const buttons = [...(panel.current?.querySelectorAll('button:not(:disabled)') ?? [])]
        if (!buttons.length) return
        const first = buttons[0], last = buttons[buttons.length-1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    place()
    const focus = requestAnimationFrame(() => {
      place()
      panel.current?.querySelector('button[aria-pressed="true"]:not(:disabled), button:not(:disabled)')?.focus({ preventScroll: true })
    })
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',key)
    window.addEventListener('resize',place)
    window.addEventListener('scroll',place,true)
    return () => {
      cancelAnimationFrame(focus)
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('keydown',key)
      window.removeEventListener('resize',place)
      window.removeEventListener('scroll',place,true)
    }
  }, [open,mode,setActive])

  const close = () => { setActive(null); trigger.current?.focus() }
  return (
    <>
      <button ref={trigger} type="button" aria-label={mode === 'in' ? 'Check-in date' : 'Check-out date'} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? `hero-calendar-${mode}` : undefined} onClick={() => setActive(open ? null : mode)} className={`hero-booking-field hero-date-trigger text-left transition hover:bg-[#fffef9] ${open ? 'hero-date-active' : ''}`}>
        <CalendarDays className="h-5 w-5 shrink-0 text-sun-text" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-[0.6rem] font-bold uppercase tracking-[0.15em] text-forest/55">Date {mode}</span>
          <span className="mt-1.5 block truncate text-[0.85rem] font-semibold text-forest sm:text-[0.9rem]">{value ? fmtDate(value,{ day:'numeric',month:'short',year:'numeric' }) : 'Select date'}</span>
        </span>
      </button>
      {open && position && createPortal(
        <div ref={panel} id={`hero-calendar-${mode}`} role="dialog" aria-modal="true" aria-label={title} data-lenis-prevent className="hero-calendar" style={position} onPointerDown={(event) => event.stopPropagation()}>
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-forest/10 pb-3">
            <div><p className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-sun-text">Your hilltop escape</p><p className="mt-1 text-sm font-semibold text-forest">{title}</p></div>
            <button type="button" aria-label="Close calendar" onClick={close} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-forest hover:bg-forest/10"><X className="h-4 w-4" /></button>
          </div>
          <DateRangePicker selectionMode={mode} checkIn={checkIn} checkOut={checkOut} onChange={(start,end) => {
            onChange(start,end)
            if (!start) return
            if (mode === 'in' || !end) setActive('out')
            else close()
          }} />
        </div>,document.body
      )}
    </>
  )
}
