import assert from 'node:assert/strict'
import { test } from 'node:test'
import { STAY_TYPES, guestTotal, guestTypesFromQuery, normalizeGuestTypes, resizeGuestTypes, stayTypeFor } from '../src/lib/guestTypes.js'
import { stayQuery, stayQuote } from '../src/lib/booking.js'
import { priceFor, recommendedFor, rooms } from '../src/data/rooms.js'

test('all guest types count toward room occupancy and survive search links', () => {
  const guestTypes = { adults: 3, children: 1 }
  const query = new URLSearchParams(stayQuery({ guests: 2, guestTypes, plan: 'MAP', checkIn: '2027-01-05', checkOut: '2027-01-07' }))
  assert.equal(guestTotal(guestTypes), 4)
  assert.equal(query.get('guests'), '4')
  assert.equal(query.get('plan'), 'MAP')
  assert.equal(query.get('in'), '2027-01-05')
  assert.deepEqual(guestTypesFromQuery(query), guestTypes)
})

test('old total-only links still work and unfiltered rooms remain unfiltered', () => {
  assert.deepEqual(guestTypesFromQuery(new URLSearchParams('guests=5')), { adults: 5, children: 0 })
  assert.deepEqual(guestTypesFromQuery(new URLSearchParams('guests=4&adults=2&children=1&seniors=1')), { adults: 3, children: 1 })
  assert.equal(guestTypesFromQuery(new URLSearchParams()), null)
  assert.equal(stayQuery({}), '')
})

test('invalid guest values respect the existing occupancy limits', () => {
  assert.deepEqual(normalizeGuestTypes({ adults: -4, children: 'invalid' }), { adults: 1, children: 0 })
  assert.equal(guestTotal(normalizeGuestTypes({ adults: 12, children: 10 })), 15)
  assert.equal(guestTotal(normalizeGuestTypes({ adults: 3, children: 3 }, 2, 4)), 4)
})

test('changing the total filter keeps children where possible', () => {
  const value = { adults: 3, children: 1 }
  assert.deepEqual(resizeGuestTypes(value, 5), { adults: 4, children: 1 })
  assert.deepEqual(resizeGuestTypes(value, 3), { adults: 2, children: 1 })
  assert.equal(guestTotal(resizeGuestTypes(value, 1)), 1)
})

test('every stay type matches its guest count and finds rooms', () => {
  for (const { value, adults } of STAY_TYPES) {
    assert.equal(stayTypeFor(adults), value)
    assert.ok(recommendedFor(adults).length > 0, value)
  }
  assert.equal(stayTypeFor(3), 'group')
})

test('one guest pays the same as two on both plans', () => {
  for (const room of rooms.filter((item) => item.minGuests === 1)) for (const plan of ['BB', 'MAP']) {
    const one = priceFor(room, 1, plan), two = priceFor(room, 2, plan)
    assert.equal(one.guests, 1)
    assert.deepEqual([one.total, one.min, one.max], [two.total, two.min, two.max])
    const quoteOne = stayQuote(room, 1, plan, 2), quoteTwo = stayQuote(room, 2, plan, 2)
    assert.deepEqual([quoteOne.total, quoteOne.min, quoteOne.mealLabel], [quoteTwo.total, quoteTwo.min, quoteTwo.mealLabel])
  }
})
