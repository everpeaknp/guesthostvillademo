# Footer water background

Next.js / React, raw WebGL2, no additional runtime dependency. The existing forest
green (`#07120f`), white and sage theme is retained. All code is in
`FooterWater.jsx`: settings, vertex shader, simulation shader, render shader and
React lifecycle. `Footer.jsx` mounts it; `src/app/globals.css` controls stacking.

Change the footer's existing backend `heroImage` setting, or change
`'/images/night-aerial.webp'` in `Footer.jsx`. Remote image servers must allow
cross-origin image access. If loading, CORS, WebGL2 or half-float render targets
fail, the original HTML background remains visible. Nothing is hidden until a
complete static WebGL frame has been drawn.

Tune the commented `WATER` constants at the top of `FooterWater.jsx`:

| Setting | Meaning |
| --- | --- |
| dropRadius | Radius relative to the shorter footer side |
| dropStrength | Height of the pointer disturbance |
| damping | Retained height per fixed 60 Hz update |
| refractionStrength | Background displacement |
| specularStrength | Crest highlight brightness |
| chromaticAberration | Color separation on strong ripples |
| simResolution | Long side of the simulation grid |

The two RG16F targets each store current and previous heights in R/G. Simulation
uses a fixed 60 Hz step, continuous Gaussian line splats between input positions,
and absorbing edges. Faster input increases radius and amplitude. Rendering uses
height derivatives, refraction, crest light and faint color separation. The last
half second fades the remaining displacement before clearing at three seconds.
No animation frames run when calm, outside the viewport, or in a hidden tab.

The default Canvas2D composition draws the image with an object-fit cover crop,
the original dark overlays, and a copy of the large HTML wordmark. The wordmark's
HTML stays in the layout with its accessible label; its visual copy is hidden
only while WebGL is ready. Navigation and other HTML content remain above the
canvas. Arbitrary HTML is not rasterized; only the large decorative wordmark and
background image are refracted.

For a custom Canvas2D background, pass a stable callback (declared outside your
component, or memoized with `useCallback`):

```jsx
function drawBackground(ctx, { width, height }) {
  ctx.fillStyle = '#07120f'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#ffffff'
  ctx.font = `600 ${width * 0.12}px sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText("G'HOST VILLA", width / 2, height * 0.85)
}

<FooterWater imageSrc={imageUrl} wordmark="G'HOST VILLA" drawBackground={drawBackground} />
```

The callback receives CSS pixel dimensions and an already DPR-scaled context.
It also receives `footer` and the loaded `image`. Keep the corresponding plain
HTML background for fallback. Normal touch scrolling is preserved: touch pointer
events disturb the surface until the browser takes over a scroll gesture.
