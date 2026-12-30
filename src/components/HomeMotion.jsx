'use client'

import { forwardRef, useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react'
import { useStill } from './Parallax.jsx'

// Shared feel for the home page: long, soft arrivals and quick, firm answers to a click.
const ARRIVE = [0.22, 0.61, 0.36, 1]
const ANSWER = { type: 'spring', stiffness: 380, damping: 34 }

const line = { hidden: {}, show: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } } }
const word = {
  hidden: { opacity: 0, y: '0.45em', filter: 'blur(8px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: ARRIVE } },
}

/** Section heading whose words come into focus one after another. */
export function RiseHeading({ children, className = '' }) {
  const still = useStill()
  if (still || typeof children !== 'string') return <h2 className={className}>{children}</h2>
  return (
    <motion.h2 className={className} variants={line} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
      {children.split(' ').map((text, i) => (
        <span key={i}>{i > 0 && ' '}<motion.span variants={word} className="inline-block">{text}</motion.span></span>
      ))}
    </motion.h2>
  )
}

/** Two or more choices with an underline that slides to the chosen one. */
export function ViewTabs({ label, options, value, onChange }) {
  const id = useId()
  return (
    <div role="group" className="no-scrollbar flex gap-6 overflow-x-auto overflow-y-hidden border-b border-forest/15" aria-label={label}>
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onChange(option.id)}
          className={`relative shrink-0 whitespace-nowrap py-3 text-sm font-semibold transition-colors ${value === option.id ? 'text-forest' : 'text-forest/65 hover:text-forest'}`}>
          {option.label}
          {value === option.id && <motion.span layoutId={id} transition={ANSWER} className="absolute inset-x-0 bottom-0 h-0.5 bg-forest" aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}

export const RoundButton = forwardRef(function RoundButton({ label, onClick, children, className = 'border border-forest/20 bg-white text-forest hover:bg-forest hover:text-white' }, ref) {
  return (
    <motion.button ref={ref} type="button" aria-label={label} onClick={onClick} whileTap={{ scale: 0.9 }} transition={ANSWER}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${className}`}>
      {children}
    </motion.button>
  )
})

const slide = {
  enter: (direction) => ({ opacity: 0, x: direction * 36 }),
  rest: { opacity: 1, x: 0 },
  leave: (direction) => ({ opacity: 0, x: direction * -36 }),
}
const swipe = (go) => ({
  drag: 'x',
  dragConstraints: { left: 0, right: 0 },
  dragElastic: 0.18,
  dragSnapToOrigin: true,
  onDragEnd: (_, { offset, velocity }) => {
    if (Math.abs(offset.x) > 70 || Math.abs(velocity.x) > 500) go(offset.x < 0 ? 1 : -1)
  },
})

/** Question and answer list; one answer open at a time. */
export function Answers({ items }) {
  const id = useId()
  const [open, setOpen] = useState(-1)
  return (
    <div className="divide-y divide-forest/15 border-y border-forest/15">
      {items.map((item, i) => (
        <div key={item.q}>
          <h3 className="!font-body !text-sm !font-semibold !tracking-normal text-forest">
            <button type="button" id={`${id}q${i}`} aria-expanded={open === i} aria-controls={`${id}a${i}`} onClick={() => setOpen(open === i ? -1 : i)}
              className="flex min-h-11 w-full items-center justify-between gap-5 py-4 text-left">
              <span>{item.q}</span>
              <motion.span animate={{ rotate: open === i ? 45 : 0 }} transition={ANSWER} className="shrink-0 text-forest/65" aria-hidden="true"><Plus className="h-4 w-4" /></motion.span>
            </button>
          </h3>
          {/* Stays in the page when closed, so search engines and in-page links still find it. */}
          <motion.div id={`${id}a${i}`} role="region" aria-labelledby={`${id}q${i}`} initial={false}
            animate={open === i ? { height: 'auto', opacity: 1, visibility: 'visible' } : { height: 0, opacity: 0, transitionEnd: { visibility: 'hidden' } }}
            transition={{ duration: 0.35, ease: ARRIVE }} className="overflow-hidden">
            <p className="max-w-2xl pb-5 text-sm leading-relaxed text-forest/75">{item.a}</p>
          </motion.div>
        </div>
      ))}
    </div>
  )
}

/** Full-screen photo with next and previous: buttons, arrow keys or a swipe. */
export function PhotoViewer({ photo, src, index, count, direction, onGo, onClose, closeRef }) {
  const glass = 'bg-white/15 text-white hover:bg-white hover:text-forest-dark'
  return (
    <motion.div role="dialog" aria-modal="true" aria-label="Expanded gallery image" data-lenis-prevent
      className="fixed inset-0 z-[60] flex flex-col bg-forest-dark/95 p-4 text-white backdrop-blur-sm sm:p-6"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose}>
      <div className="flex items-center justify-between">
        <p className="text-sm tabular-nums text-white/75">{index + 1} / {count}</p>
        <RoundButton ref={closeRef} label="Close gallery" onClick={onClose} className={glass}><X className="h-5 w-5" aria-hidden="true" /></RoundButton>
      </div>
      <div className="relative min-h-0 flex-1">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div key={photo.src} custom={direction} variants={slide} initial="enter" animate="rest" exit="leave" transition={{ duration: 0.4, ease: ARRIVE }}
            className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center py-4">
            <motion.img src={src} alt={photo.alt} draggable={false} {...swipe(onGo)} onClick={(event) => event.stopPropagation()}
              initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={{ duration: 0.5, ease: ARRIVE }}
              className="max-h-full max-w-full cursor-grab rounded-2xl object-contain active:cursor-grabbing" style={{ touchAction: 'pan-y' }} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center justify-between gap-4" onClick={(event) => event.stopPropagation()}>
        <RoundButton label="Previous photo" onClick={() => onGo(-1)} className={glass}><ChevronLeft className="h-5 w-5" aria-hidden="true" /></RoundButton>
        <p className="max-w-xl text-center text-sm text-white/85" aria-live="polite">{photo.alt}</p>
        <RoundButton label="Next photo" onClick={() => onGo(1)} className={glass}><ChevronRight className="h-5 w-5" aria-hidden="true" /></RoundButton>
      </div>
    </motion.div>
  )
}
