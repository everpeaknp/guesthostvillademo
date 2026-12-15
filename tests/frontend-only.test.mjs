import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { frontendMediaUrl } from '../src/lib/media.js'
import { fetchWishlistFromBackend, getWishlistSlugs, toggleStayWishlist } from '../src/lib/wishlist.js'
import { recordBookingInBackend } from '../src/lib/booking.js'

test('media saved with backend URLs loads from the frontend origin', () => {
  for (const prefix of ['', 'http://127.0.0.1:8000', 'https://cms.example.com', '//cms.example.com']) {
    assert.equal(frontendMediaUrl(`${prefix}/images/hero.webp`), '/images/hero.webp')
    assert.equal(frontendMediaUrl(`${prefix}/media/images/hero.webp`), '/images/hero.webp')
    assert.equal(frontendMediaUrl(`${prefix}/videos/stock-hero.mp4`), '/videos/stock-hero.mp4')
  }
  assert.equal(frontendMediaUrl(undefined), undefined)
})

test('all media referenced by the frontend is bundled in public', () => {
  function walk(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? walk(`${directory}/${entry.name}`) : [`${directory}/${entry.name}`],
    )
  }
  for (const file of walk('src')) {
    const content = readFileSync(file, 'utf8')
    for (const [path] of content.matchAll(/\/(?:images|videos)\/[\w./-]+\.(?:webp|png|jpg|svg|mp4)/g)) {
      assert(existsSync(`public${path}`), `${file} references missing media: ${path}`)
    }
  }
})

test('wishlist and booking actions work without contacting a backend', async (t) => {
  const storage = new Map()
  let requests = 0
  t.mock.method(globalThis, 'fetch', async () => { requests += 1; throw new Error('Backend disconnected') })
  for (const key of ['window', 'localStorage']) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key)
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key])
  }
  Object.defineProperty(globalThis, 'window', { value: { dispatchEvent() {} }, configurable: true })
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      get length() { return storage.size },
      key: (index) => [...storage.keys()][index],
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
    configurable: true,
  })
  const slug = 'city-view-room'
  assert.equal(await toggleStayWishlist(slug), true)
  assert(getWishlistSlugs().includes(slug))
  assert((await fetchWishlistFromBackend()).includes(slug))
  assert.equal(await toggleStayWishlist(slug), false)
  assert(!getWishlistSlugs().includes(slug))
  assert.equal(await recordBookingInBackend({ room: { id: slug } }), null)
  assert.equal(requests, 0)
})
