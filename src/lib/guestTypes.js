import { MAX_GUESTS } from '../data/rooms.js'

export const GUEST_TYPES = [
  { key: 'adults', label: 'Adults', singular: 'adult' },
  { key: 'children', label: 'Children', singular: 'child' },
  { key: 'seniors', label: 'Seniors', singular: 'senior' },
]
export const DEFAULT_GUEST_TYPES = { adults: 2, children: 0, seniors: 0 }

export const guestTotal = (value) => GUEST_TYPES.reduce((total, { key }) => total + (value?.[key] || 0), 0)

export function normalizeGuestTypes(value = DEFAULT_GUEST_TYPES, min = 2, max = MAX_GUESTS) {
  const result = { adults: 0, children: 0, seniors: 0 }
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
export function resizeGuestTypes(value, total, min = 2, max = MAX_GUESTS) {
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

export function guestTypesFromQuery(query, min = 2, max = MAX_GUESTS) {
  if (GUEST_TYPES.some(({ key }) => query.has(key))) {
    return normalizeGuestTypes(Object.fromEntries(GUEST_TYPES.map(({ key }) => [key, query.get(key)])), min, max)
  }
  const total = Number(query.get('guests'))
  return total > 0 ? normalizeGuestTypes({ adults: total }, min, max) : null
}

export function guestTypesSummary(value) {
  return GUEST_TYPES.filter(({ key }) => value?.[key] > 0).map(({ key, label, singular }) =>
    `${value[key]} ${value[key] === 1 ? singular : label.toLowerCase()}`,
  ).join(', ')
}
