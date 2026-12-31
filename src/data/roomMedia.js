/**
 * The three pictures or videos of each stay: [big one, small top, small bottom].
 * They show on the room's card and at the top of the room's own page.
 *
 * To use your own: put the file in public/images/ or public/videos/ and write its path here.
 *   Picture: '/images/room-couple.webp'
 *   Video:   '/videos/hero-pool.mp4'  (it plays silently in a loop)
 *   Video with a still that shows while it loads: { src: '/videos/hero-pool.mp4', poster: '/images/room-couple.webp' }
 */
export const roomMedia = {
  'mountain-view-room': ['/images/room-couple.webp', '/images/pyramid.webp', '/images/garden.webp'],
  'city-view-room': ['/images/room-deluxe.webp', '/images/day-aerial.webp', '/images/pyramid.webp'],
  'pyramid-dome-house': ['/images/pyramid.webp', '/images/room-couple.webp', '/images/room-deluxe.webp'],
  suite: ['/images/garden.webp', '/images/hero.webp', '/images/day-aerial.webp'],
  'group-section': ['/images/day-aerial.webp', '/images/garden.webp', '/images/night-aerial.webp'],
  'villa-top-floor': ['/images/hero.webp', '/images/day-aerial.webp', '/images/garden.webp'],
  'ground-floor': ['/images/garden.webp', '/images/day-aerial.webp', '/images/hero.webp'],
  'villa-top-plus-suite': ['/images/hero.webp', '/images/garden.webp', '/images/day-aerial.webp'],
  'villa-top-plus-group-section': ['/images/day-aerial.webp', '/images/hero.webp', '/images/garden.webp'],
  'whole-villa': ['/images/night-aerial.webp', '/images/hero.webp', '/images/garden.webp'],
  'whole-villa-plus-pyramid': ['/images/hero.webp', '/images/night-aerial.webp', '/images/pyramid.webp'],
}
