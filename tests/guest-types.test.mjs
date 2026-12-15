import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guestTotal, guestTypesFromQuery, normalizeGuestTypes, resizeGuestTypes } from '../src/lib/guestTypes.js'
import { stayQuery } from '../src/lib/booking.js'

test('all guest types count toward room occupancy and survive search links', () => {
  const guestTypes = { adults: 2, children: 1, seniors: 1 }
  const query = new URLSearchParams(stayQuery({ guests: 2, guestTypes, plan: 'MAP', checkIn: '2027-01-05', checkOut: '2027-01-07' }))
  assert.equal(guestTotal(guestTypes), 4)
  assert.equal(query.get('guests'), '4')
  assert.equal(query.get('plan'), 'MAP')
  assert.equal(query.get('in'), '2027-01-05')
  assert.deepEqual(guestTypesFromQuery(query), guestTypes)
})

test('old total-only links still work and unfiltered rooms remain unfiltered', () => {
  assert.deepEqual(guestTypesFromQuery(new URLSearchParams('guests=5')), { adults: 5, children: 0, seniors: 0 })
  assert.equal(guestTypesFromQuery(new URLSearchParams()), null)
  assert.equal(stayQuery({}), '')
})

test('invalid guest values respect the existing occupancy limits', () => {
  assert.deepEqual(normalizeGuestTypes({ adults: -4, children: 'invalid', seniors: 1 }), { adults: 1, children: 0, seniors: 1 })
  assert.equal(guestTotal(normalizeGuestTypes({ adults: 12, children: 10, seniors: 5 })), 15)
  assert.equal(guestTotal(normalizeGuestTypes({ adults: 2, children: 2, seniors: 2 }, 2, 4)), 4)
})

test('changing the total filter keeps children and seniors where possible', () => {
  const value = { adults: 2, children: 1, seniors: 1 }
  assert.deepEqual(resizeGuestTypes(value, 5), { adults: 3, children: 1, seniors: 1 })
  assert.deepEqual(resizeGuestTypes(value, 3), { adults: 1, children: 1, seniors: 1 })
  assert.equal(guestTotal(resizeGuestTypes(value, 1)), 2)
})
