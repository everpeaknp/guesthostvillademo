# G'Host Villa Hotel & Restaurant: website

Next.js 15 (App Router) + Tailwind CSS + Framer Motion. Builds to a static site (`output: 'export'`), ready for Cloudflare Pages.

```bash
npm install
npm run dev       # local preview at http://localhost:3000
npm run build     # production build → out/
```

Development uses `.next-dev/`; production builds use `.next/` and export to `out/`. This lets you run a build while the development server is open without breaking refresh or hot reload. Use `npm run dev` while editing; `npm start` serves the last exported build.

## Frontend only

The site uses bundled content from `src/data/` and makes no Django API requests. No backend server or `NEXT_PUBLIC_API_BASE_URL` setting is needed.

Images are served from `public/images/` and videos from `public/videos/`, using paths on the frontend origin. These assets are included in the static export.

Wishlist, profile, address, and demo payment state stay in browser localStorage. Login and registration create local demo sessions; password changes are unavailable. Booking inquiries continue through WhatsApp. The existing eSewa sandbox integration calls eSewa directly.

## Pages
`/` Home · `/rooms` · `/menu` · `/faq` · `/jobs`. Each lives in `src/app/<route>/page.jsx` and renders a view from `src/_views/`.
The navbar links are set in `src/data/site.js` (`navLinks`).

## Frontend content

Edit these bundled files to update the site content.

| Content | File |
|------------------------------------|----------------------------------------|
| Contact details, navigation, stats | `src/data/site.js` |
| Menu and prices | `src/data/menu.js` |
| Rooms and prices | `src/data/rooms.js` |
| FAQ answers | `src/data/faq.js` |
| Reviews | `src/data/reviews.js` |
| Gallery | `src/data/gallery.js` |
| Job openings | `src/data/jobs.js` |

Everything in `[SQUARE BRACKETS]` on the live page is a placeholder for you to replace.

### Menu prices
Open `src/data/menu.js`. Each item looks like `{ name: 'Veg burger', price: 250, veg: true }`.
- Change `price`, save, done. No component changes needed.
- Items with variants use `options: [{ label: 'Steamed', price: 260 }, …]`.
- `veg: true` = veg marker, `veg: false` = non-veg marker, leave out = no marker (unknown/mixed).
  **Please review these flags**: egg dishes, ramen, "Villa Special" etc. are left unmarked.
- `pick: true` shows the "Chef's pick" tag. I tagged a few as examples; choose your own.
- `price: null` shows "Ask staff" (used for spirits & coolers, whose prices were unreadable in the source menu).
- Short descriptions are added only where the dish is self-explanatory. Add `desc: '…'` to any item.

### Phone & WhatsApp
In `src/data/site.js` set `phoneTel` (e.g. `+9779812345678`), `whatsappNumber` (digits only, e.g. `9779812345678`), and the `…Display` texts. All Call / WhatsApp buttons update automatically.

### Swap photos
Put new files in `public/images/` (WebP, ~1200px wide is plenty) and update the paths in `rooms.js`, `gallery.js`, or the components (`Hero.jsx` uses `hero.webp`; `Story.jsx` uses `pyramid.webp`; `Visit.jsx` and `CtaBanner.jsx` use `night-aerial.webp`). Keep the descriptive `alt` text. If a building gets cropped, adjust the `object-[x%_y%]` class next to the image.
For social sharing, `public/images/og.jpg` is the Open Graph image.

### Menu PDF
`public/ghost-villa-menu.pdf` was generated from `menu.js`. After changing prices, regenerate it:
```bash
node scripts/menu-to-html.mjs   # writes scripts/menu-print.html
```
Open that file in a browser → Print → Save as PDF → save as `public/ghost-villa-menu.pdf`.

### SEO
- `src/app/layout.jsx`: replace `YOUR-DOMAIN.com` (metadataBase + JSON-LD) and the `[EMAIL]` / `+977XXXXXXXXXX` placeholders. Per-page titles are set in each `page.jsx`.
- Add real coordinates or the Google Maps place name to `mapsQuery` in `site.js`.

## Deploy to Cloudflare Pages
Build command: `npm run build`   Build output directory: `out`   (Node 18.18+).

For Cloudflare Workers Builds, use `npm run build` as the build command and
`npx wrangler deploy` as the deploy command. `wrangler.jsonc` deploys the static
`out/` directory; OpenNext is not needed for this static export.
