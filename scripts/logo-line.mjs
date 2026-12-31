// Draws the logo (public/images/logo-icon.png, 1000 wide) as one unbroken pen line and writes src/data/logoLine.js.
// Run: node scripts/logo-line.mjs
import { writeFileSync } from 'node:fs'

let seed = 7
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const at = ([x, y]) => `${x.toFixed(0)} ${y.toFixed(0)}`
const line = (...points) => points.map((p) => `L${at(p)}`).join('')

/** One side of a cypress: short branches that stick out and slope down, going up or down between two points. */
function side(from, to, out) {
  const steps = Math.max(3, Math.round(Math.abs(to[1] - from[1]) / 27))
  let d = ''
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    const x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t
    const reach = (4 + random() * 8) * (i % 2 ? 1 : -0.55)
    d += `L${at([x + out * reach, y + (i % 2 ? 6 : -3)])}`
  }
  return d + line(to)
}

const roof = [57, 700], sunLeft = [122, 596], sunRight = [674, 372]
const path = `M${at(roof)}` + line([133, 626])
  + side([133, 626], [206, 338], -1) + side([206, 338], [244, 520], 1) // left cypress
  + line([285, 522], [348, 456], [527, 412], [630, 512], [648, 503])    // the house behind
  + side([648, 503], sunRight, -1)                                       // up the edge of the middle cypress
  + `A338 338 0 1 0 ${at(sunLeft)}`                                      // round the sun
  + line([133, 626], [57, 700], [100, 700], [245, 556], [408, 700], [528, 700], [742, 504], [940, 700], [998, 700], [832, 530]) // the front roofs
  + side([832, 530], [796, 338], 1) + side([796, 338], [752, 464], -1)  // right cypress
  + side([752, 464], [709, 275], 1) + side([709, 275], sunRight, -1)    // back to where the sun met the tree
writeFileSync(new URL('../src/data/logoLine.js', import.meta.url), `// One pen line, made by scripts/logo-line.mjs. Do not edit by hand.\nexport const logoLine = '${path}'\n`)
