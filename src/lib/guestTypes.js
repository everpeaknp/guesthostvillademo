import { MAX_GUESTS } from '../data/rooms.js'

export const GUEST_TYPES = [
  { key: 'adults', label: 'Adults', singular: 'adult' },
  { key: 'children', label: 'Children', singular: 'child' },
]
export const DEFAULT_GUEST_TYPES = { adults: 2, children: 0 }

// The kind of stay follows from how many are coming, so the two can never disagree.
export const STAY_TYPES = [
  { value: 'individual', label: 'Individual', adults: 1 },
  { value: 'couple', label: 'Couple', adults: 2 },
  { value: 'group', label: 'Group', adults: 4 },
]
export const stayTypeFor = (total) => (total <= 1 ? 'individual' : total === 2 ? 'couple' : 'group')

export const guestTotal = (value) => GUEST_TYPES.reduce((total, { key }) => total + (value?.[key] || 0), 0)

export function normalizeGuestTypes(value = DEFAULT_GUEST_TYPES, min = 1, max = MAX_GUESTS) {
  const result = { adults: 0, children: 0 }
  let remaining = max
  for (const { key } of GUEST_TYPES) {
    const count = Math.max(0, Math.trunc(Number(value?.[key])) || 0)
    result[key] = Math.min(remaining, count)
    remaining -= result[key]
  }
  result.adults += Math.max(0, min - guestTotal(result))
  return result
}

/** Keep the existing breakdown where possible when the total slider changes. */
export function resizeGuestTypes(value, total, min = 1, max = MAX_GUESTS) {
  const next = normalizeGuestTypes(value, min, max)
  const target = Math.max(min, Math.min(max, Math.trunc(Number(total)) || min))
  let difference = target - guestTotal(next)
  if (difference >= 0) next.adults += difference
  else for (const { key } of GUEST_TYPES) {
    const remove = Math.min(next[key], -difference)
    next[key] -= remove
    difference += remove
  }
  return next
}

export function guestTypesFromQuery(query, min = 1, max = MAX_GUESTS) {
  if (GUEST_TYPES.some(({ key }) => query.has(key)) || query.has('seniors')) {
    // Links shared before seniors were removed count them as adults.
    const adults = (Number(query.get('adults')) || 0) + (Number(query.get('seniors')) || 0)
    return normalizeGuestTypes({ adults, children: query.get('children') }, min, max)
  }
  const total = Number(query.get('guests'))
  return total > 0 ? normalizeGuestTypes({ adults: total }, min, max) : null
}

export function guestTypesSummary(value) {
  return GUEST_TYPES.filter(({ key }) => value?.[key] > 0).map(({ key, label, singular }) =>
    `${value[key]} ${value[key] === 1 ? singular : label.toLowerCase()}`,
  ).join(', ')
}
