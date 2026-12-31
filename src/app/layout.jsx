import 'lenis/dist/lenis.css'
import './globals.css'
import { seasonScript } from '../data/seasons.js'
import { introScript } from '../data/intro.js'
import Providers from '../components/Providers.jsx'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '')
const OG_IMAGE = '/images/og.jpg'

export const metadata = {
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: {
    default: "G'Host Villa Hotel & Restaurant in Sarangkot, Pokhara",
    template: "%s | G'Host Villa",
  },
  description:
    'Hilltop villa stay, restaurant and bar in Sarangkot, Pokhara, Nepal. Rooms with breakfast, fresh food, and valley and Himalayan views. Call or WhatsApp to book.',
  icons: { icon: '/images/logo-icon.png' },
  openGraph: {
    type: 'website',
    siteName: "G'Host Villa Hotel & Restaurant",
    title: "G'Host Villa, Sarangkot, Pokhara",
    description: 'A hilltop villa, restaurant and bar in Sarangkot with valley and Himalayan views.',
    images: [OG_IMAGE],
  },
  twitter: { card: 'summary_large_image' },
}

export const viewport = { themeColor: '#FFFFFF' }

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': ['Hotel', 'Restaurant'],
  name: "G'Host Villa Hotel & Restaurant",
  description: 'Hilltop villa stay, restaurant and bar in Sarangkot, Pokhara, Nepal with valley and Himalayan views.',
  telephone: '+9779860106709',
  email: 'theghostvilla@gmail.com',
  servesCuisine: ['Nepali', 'Newari', 'Momo', 'Pizza & Pasta', 'Barbecue', 'Bar & Cocktails'],
  image: SITE_URL ? `${SITE_URL}${OG_IMAGE}` : OG_IMAGE,
  ...(SITE_URL ? { url: `${SITE_URL}/`, hasMenu: `${SITE_URL}/menu` } : {}),
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Sarangkot Road, Ranipauwa (Fulbari)',
    addressLocality: 'Pokhara',
    addressRegion: 'Gandaki Province',
    postalCode: '33700',
    addressCountry: 'NP',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* The season the guest chose last time, set before anything is painted */}
        <script dangerouslySetInnerHTML={{ __html: seasonScript }} />
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <link rel="preload" as="image" href="/images/hero/villa-dusk.webp" fetchPriority="high" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Crimson Text for the whole site */}
        <link
          href="https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,400;0,600;0,700;1,400;1,600&display=swap"
          rel="stylesheet"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body style={{ '--contour-image': 'url("/images/contour.svg")' }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
