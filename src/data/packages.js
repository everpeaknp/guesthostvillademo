// ─────────────────────────────────────────────────────────────
//  PACKAGES DATA: Shared by /packages and /packages/[slug]
// ─────────────────────────────────────────────────────────────

export const packages = [
  {
    id: 'bb', label: 'BB', badge: 'BB', title: 'Bed & Breakfast',
    intro: 'Room accommodation with breakfast every morning, one plate per guest.',
    description: 'Choose your rooms, guest count and dates. Breakfast is included every morning; lunch and dinner are ordered separately.',
    image: '/images/room-couple.webp', defaultGuests: '2',
  },
  {
    id: 'map', label: 'MAP', badge: 'MAP', title: 'Modified American Plan',
    intro: 'Room accommodation with breakfast and lunch or dinner every day.',
    description: 'Choose your rooms, guest count and dates. Includes one breakfast plate per guest each morning and one main meal daily.',
    image: '/images/pyramid.webp', defaultGuests: '2',
  },
]

export const extras = [
  {
    title: 'Breakfast at the pyramid',
    text: 'Start slowly with fresh breakfast and mountain air under the pyramid roof.',
    image: '/images/pyramid.webp',
  },
  {
    title: 'Garden BBQ & bonfire',
    text: 'Gather on the lawns for grilled platters, warm fire and valley lights.',
    image: '/images/garden.webp',
  },
  {
    title: 'Hilltop celebration setup',
    text: 'Flowers, custom dinner tables and flexible spaces for birthdays or retreats.',
    image: '/images/day-aerial.webp',
  },
]

export const packageFaqs = [
  {
    q: 'Do you require a deposit to confirm a package?',
    a: 'Small room stays are confirmed directly on WhatsApp with no advance payment. Group bookings and full-villa buyouts may require a small booking deposit once dates and menu are finalized.',
  },
  {
    q: 'Can we add extra beds or floor mattresses for larger groups?',
    a: 'Groups above 13 use shared rooms with hall floor beds/mattresses. Breakfast is included every morning, one plate per guest. Ask the host to confirm the layout and total price.',
  },
  {
    q: 'What about food for children?',
    a: 'We prepare mild, kid-friendly meals on request at the pyramid restro. Children sharing existing beds are priced on request or at reduced child rates for group packages.',
  },
  {
    q: 'Can you arrange birthday or anniversary decorations?',
    a: 'Yes—let us know your occasion in the enquiry form or on WhatsApp and our team can set up flowers, candles, cake or garden seating.',
  },
]
