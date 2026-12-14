export const roomInclusions = [
  'Breakfast included every morning: one plate per guest',
  'Attached bathroom with geyser hot water',
  'Free Wi-Fi',
]

const rates = { 'mountain-view-room': 7200, 'city-view-room': 5800, suite: 4800 }
const amenity = /breakfast|wi-?fi|bathroom|hot water|geyser/i
export const isCancellationClaim = (value) => /cancel|refund/i.test(String(value))

export function roomAmenityText(value) {
  return String(value).replace(/\b(?:free\s+)?(?:high[- ]speed|fast)\s+wi-?fi\b/gi, 'Free Wi-Fi')
    .replace(/attached bathroom with (?:24\/7 )?hot water/gi, 'Attached bathroom with geyser hot water')
}

export function roomFeatureList(items = []) {
  return [...roomInclusions, ...items.filter((item) => item?.trim() && !amenity.test(item) && !isCancellationClaim(item))]
}

// Apply the owner's current rates and inclusions to CMS rooms as well as local rooms.
export function normalizeRoomDetails(room) {
  const rate = rates[room.id]
  return {
    ...room,
    ...(rate ? { price: rate, pricing: { ...room.pricing, type: 'base+extra', base: rate, included: 2, extra: room.pricing?.extra ?? 1500 } } : {}),
    features: roomFeatureList(room.features),
    amenities: roomFeatureList(room.amenities),
    ...(room.customFacts?.length ? { customFacts: room.customFacts.filter((item) => !isCancellationClaim(item.title + ' ' + item.text)).map((item) => ({ ...item, text: roomAmenityText(item.text) })) } : {}),
    ...(room.includedItems?.length ? { includedItems: roomFeatureList(room.includedItems) } : {}),
  }
}
