import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guestAllocation, roomsAvailable } from '../src/lib/packageBooking.js'
import { normalizeRoomDetails, roomFeatureList, roomAmenityText } from '../src/lib/roomDetails.js'
import { rooms, plans, priceFor, groupHint } from '../src/data/rooms.js'

test('couple room counts follow guest occupancy', () => {
  for (const [guests, count] of [[2, 1], [4, 2], [6, 3]]) {
    assert.equal(guestAllocation(guests).rooms, count)
    assert.equal(guestAllocation(guests).extraAdults, 0)
  }
})

test('three guests can choose two rooms or one room plus an extra adult', () => {
  assert.equal(guestAllocation(3).rooms, 2)
  assert.equal(guestAllocation(3, true).rooms, 1)
  assert.equal(guestAllocation(3, true).extraAdults, 1)
  const mv = rooms.find((room) => room.id === 'mountain-view-room')
  assert.equal(priceFor(mv, 3, 'BB').total, 8700)
  assert.equal(priceFor(mv, 3, 'MAP').total, 10250)
})

test('groups above thirteen require shared hall floor mattress confirmation', () => {
  assert.equal(guestAllocation(13).hallSharing, false)
  for (const guests of [14, 15]) {
    assert.equal(guestAllocation(guests).hallSharing, true)
    assert.equal(guestAllocation(guests).hostRequired, true)
    assert.match(groupHint(guests), /hall floor beds\/mattresses/)
  }
  assert.equal(guestAllocation(1), null)
})

test('owner room rates override stale CMS rates and preserve extra adult charges', () => {
  for (const [id, base] of [['mountain-view-room', 7200], ['city-view-room', 5800], ['suite', 4800]]) {
    const local = rooms.find((room) => room.id === id)
    const cms = normalizeRoomDetails({ ...local, price: 4500, pricing: { ...local.pricing, base: 4500 } })
    assert.equal(priceFor(local, 2, 'BB').total, base)
    assert.equal(priceFor(cms, 2, 'BB').total, base)
    assert.equal(priceFor(cms, 3, 'BB').total, base + 1500)
  }
  assert.deepEqual(plans.map((plan) => plan.id), ['BB', 'MAP'])
})

test('inclusions replace old cancellation and Wi-Fi claims without losing room features', () => {
  const features = roomFeatureList(['Free high-speed Wi-Fi', 'Breakfast included', 'Attached bathroom with hot water', 'Free cancellation within 48 hours', 'Mountain view'])
  assert(features.includes('Mountain view'))
  assert(features.includes('Breakfast included every morning: one plate per guest'))
  assert(features.includes('Attached bathroom with geyser hot water'))
  assert(features.includes('Free Wi-Fi'))
  assert(!/cancel|48|high-speed|\bfast\b/i.test(features.join(' ')))
  assert.equal(roomAmenityText('Free fast WiFi'), 'Free Wi-Fi')
})

test('a booked night blocks a multi-room selection while checkout stays exclusive', () => {
  const mv = rooms.find((room) => room.id === 'mountain-view-room')
  const cv = rooms.find((room) => room.id === 'city-view-room')
  const blocked = { [cv.id]: ['2027-01-05'] }
  assert.equal(roomsAvailable([mv, cv], '2027-01-04', '2027-01-06', blocked, rooms), false)
  assert.equal(roomsAvailable([mv, cv], '2027-01-04', '2027-01-05', blocked, rooms), true)
  assert.equal(roomsAvailable([mv], '2027-01-04', '', blocked, rooms), null)
})
