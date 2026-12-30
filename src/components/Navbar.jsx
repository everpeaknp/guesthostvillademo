'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, useMotionValue, useMotionTemplate, useTransform } from 'framer-motion'
import { User } from 'lucide-react'
import SeasonMenu from './SeasonMenu.jsx'
import Icon from './Icons.jsx'
import { lockScroll } from '../lib/smoothScroll.js'
import { directionsLink, navLinks, site, telLink, waLink } from '../data/site.js'
import { backendMediaUrl, backendWhatsAppLink, useBackendData } from '../lib/backend.jsx'

// Pages that open on a white background: the bar is glass from the start.
const PLAIN_PAGES = ['/rooms', '/about', '/packages', '/menu', '/faq', '/jobs', '/user']
const BLEND = 300 // px of scrolling over which the bar turns from clear to glass, ending where the hero ends

/** 0 = clear, over the hero; 1 = glass, past it. Follows the scroll in between. */
function useGlass(pathname) {
  const plain = PLAIN_PAGES.some((page) => pathname.startsWith(page))
  const glass = useMotionValue(plain ? 1 : 0)

  useEffect(() => {
    const update = () => {
      const hero = document.querySelector('[data-hero]')
      const end = hero ? hero.offsetHeight - 84 : 36
      const start = Math.max(0, end - BLEND)
      glass.set(plain ? 1 : Math.min(1, Math.max(0, (window.scrollY - start) / (end - start))))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [glass, plain, pathname])

  return glass
}

function NavLink({ to, className, children, ...rest }) {
  const pathname = usePathname()
  const isActive = pathname === to || (to !== '/' && pathname.startsWith(`${to}/`))
  return (
    <Link href={to} className={className({ isActive })} aria-current={isActive ? 'page' : undefined} {...rest}>
      {children}
    </Link>
  )
}

function Brand({ siteData = site }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label={`${siteData.name}, home`}>
      <span className="grid h-8 w-8 place-items-center">
        <img src={backendMediaUrl(siteData.logoImage || '/images/logo-icon.webp')} alt="" width="36" height="26" className="h-5 w-auto" />
      </span>
      <span className="whitespace-nowrap text-[1.3rem] min-[380px]:text-[1.55rem] font-semibold leading-none tracking-[-0.03em]">
        {siteData.name || "G'Host Villa"}
      </span>
    </Link>
  )
}

export default function Navbar() {
  const backend = useBackendData()
  const currentSite = backend?.site ?? site
  const allNavLinks = backend?.navLinks ?? navLinks
  const currentNavLinks = allNavLinks.filter((link) => link.showInHeader !== false && !/^\/faq\/?(?:[?#]|$)/.test(link.to))
  const currentTelLink = currentSite.phoneTel ? `tel:${currentSite.phoneTel}` : telLink
  const currentDirectionsLink = currentSite.directionsLink ?? directionsLink
  const ctaText = currentSite.navbarCtaWhatsappText || "Hello G'Host Villa! I'd like to book a stay."
  const ctaLabel = currentSite.navbarCtaLabel || 'Book a stay'
  const bookingLink = backendWhatsAppLink(currentSite, ctaText) ?? waLink(ctaText)
  const [open, setOpen] = useState(false)
  const [hideOnRoomsScroll, setHideOnRoomsScroll] = useState(false)
  const pathname = usePathname()
  const glass = useGlass(pathname)
  const share = useTransform(glass, [0.45, 0.53], [0, 100])
  const color = useMotionTemplate`color-mix(in srgb, rgb(var(--c-forest)) ${share}%, #fff)`
  const textShadow = useTransform(glass, [0, 0.4], ['0 1px 14px rgba(7,18,15,0.55)', '0 1px 14px rgba(7,18,15,0)'])

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (pathname !== '/rooms' && pathname !== '/menu') {
      setHideOnRoomsScroll(false)
      return undefined
    }
    const onScroll = () => setHideOnRoomsScroll(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  useEffect(() => {
    lockScroll(open)
    const onKey = (event) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      lockScroll(false)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <motion.header style={{ color, textShadow }} className={`site-serif fixed inset-x-0 top-0 z-40 transition-[translate,transform,opacity] duration-300 ${hideOnRoomsScroll ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}>
        <motion.div aria-hidden="true" style={{ opacity: glass }} className="nav-glass" />
        <div className="relative mx-auto flex h-[4.5rem] max-w-[1440px] items-center justify-between gap-2 px-3 min-[380px]:px-5 sm:gap-6 sm:px-8 lg:px-12">
          <Brand siteData={currentSite} />

          <div className="flex items-center gap-7">
            <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
              {currentNavLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) => `text-[1.15rem] font-semibold transition-opacity ${isActive ? 'opacity-100 underline decoration-sun decoration-2 underline-offset-8' : 'opacity-90 hover:opacity-100'}`}
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-1.5 min-[380px]:gap-2.5">
              <SeasonMenu />
              <Link
                href="/user"
                aria-label="User account"
                className={`inline-flex items-center justify-center p-1 transition-opacity ${pathname.startsWith('/user') ? 'opacity-100' : 'opacity-80 hover:opacity-100'}`}
              >
                <User className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                aria-expanded={open}
                className="grid h-10 w-10 place-items-center rounded-full border border-[color-mix(in_srgb,currentColor_40%,transparent)] lg:hidden"
              >
                <Icon name="menu" className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      {open && (
        <div role="dialog" aria-modal="true" aria-label="Menu" data-lenis-prevent className="site-serif fixed inset-0 z-50 flex flex-col lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-forest-dark/35 backdrop-blur-xs"
          />
          <div className="relative z-10 mx-3 mt-3 max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-3xl border border-white/60 bg-white/85 text-forest backdrop-blur-xl shadow-[0_24px_60px_rgba(20,41,29,0.22)]">
            <div className="flex h-16 items-center justify-between border-b border-forest/10 px-5">
              <Brand siteData={currentSite} />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-full border border-forest/20 text-forest transition hover:bg-forest hover:text-white"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
            <nav aria-label="Mobile" className="divide-y divide-forest/10 px-5 py-2">
              {[{ to: '/', label: 'Home' }, ...currentNavLinks, { to: '/user', label: 'My Account' }].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `flex min-h-[3.25rem] items-center justify-between text-2xl font-semibold transition-colors ${
                      isActive ? 'text-sun-text' : 'text-forest hover:text-sun-text'
                    }`
                  }
                >
                  {link.label}
                  <Icon name="arrow" className="h-4 w-4" />
                </NavLink>
              ))}
            </nav>
            <div className="grid gap-2.5 border-t border-forest/10 bg-forest/[0.02] p-5">
              <a
                href={bookingLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-center rounded-full bg-sun px-5 text-lg font-semibold text-white transition hover:bg-sun-dark"
              >
                {ctaLabel}
              </a>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={currentTelLink}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-forest/20 bg-white px-3 text-base font-semibold text-forest transition hover:border-forest"
                >
                  <Icon name="phone" className="h-3.5 w-3.5" />
                  <span>Call us</span>
                </a>
                <a
                  href={currentDirectionsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-forest/20 bg-white px-3 text-base font-semibold text-forest transition hover:border-forest"
                >
                  <Icon name="nav" className="h-3.5 w-3.5" />
                  <span>Directions</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export function MobileBar() {
  const backend = useBackendData()
  const currentSite = backend?.site ?? site
  const currentTelLink = currentSite.phoneTel ? `tel:${currentSite.phoneTel}` : telLink
  const bookingLink = backendWhatsAppLink(currentSite) ?? waLink()
  return (
    <div className="site-serif fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-px bg-forest/20 pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Quick contact">
      <a href={currentTelLink} className="flex min-h-14 items-center justify-center gap-2 bg-white text-lg font-semibold text-forest">
        <Icon name="phone" className="h-4 w-4" /> Call
      </a>
      <a href={bookingLink} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-center gap-2 bg-forest text-lg font-semibold text-cream">
        <Icon name="chat" className="h-4 w-4" /> Book a stay
      </a>
    </div>
  )
}
