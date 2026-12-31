// The one-line pen drawing on the home page: node scripts/villa-line.mjs
// Corners are read off public/images/about-aerial.jpg (1024 x 1024, same coordinates). Each group below is a set of
// connected lines; the script finds a route that draws a whole group without lifting the pen, going back over as
// little line as it can, then moves on to the next group. Writes src/data/villaLine.js.
import fs from 'node:fs'

let seed = 11
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a) }
const key = ([x, y]) => `${x},${y}`

const through = (points, n) => points.slice(1).reduce((all, p, i) => {
  const a = points[Math.max(0, i - 1)], b = points[i], d = points[Math.min(points.length - 1, i + 2)]
  for (let k = 1; k < n; k++) { const t = k / n; all.push([0, 1].map((c) => 0.5 * (2 * b[c] + (p[c] - a[c]) * t + (2 * a[c] - 5 * b[c] + 4 * p[c] - d[c]) * t * t + (3 * b[c] - a[c] - 3 * p[c] + d[c]) * t ** 3))) }
  all.push(p)
  return all
}, [points[0]])

/** The loose wave a pen makes for the edge of leaves: in and out, never twice the same, some bays deeper than others. */
function wavy(way, size) {
  const walk = (line) => {
    const sums = [0]
    for (let i = 1; i < line.length; i++) sums.push(sums[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
    const on = (d) => { let i = 1; while (i < line.length - 1 && sums[i] < d) i++; const t = Math.min(1, (d - sums[i - 1]) / (sums[i] - sums[i - 1] || 1)); return [0, 1].map((c) => line[i - 1][c] + (line[i][c] - line[i - 1][c]) * t) }
    return { total: sums.at(-1), beside: (d, slide, out) => { const p = on(d), q = on(d + 1), o = on(d - 1), l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, ux = (q[0] - o[0]) / l, uy = (q[1] - o[1]) / l; return [p[0] + ux * slide + uy * out, p[1] + uy * slide - ux * out] } }
  }
  // first the arm wanders, then the fingers: short runs of quick waves, then a long lazy one
  const arm = walk(way), wide = [way[0]]
  for (let at = size * rnd(1, 2), side = 1; at < arm.total - size; at += size * rnd(1.3, 2.6), side = -side) wide.push(arm.beside(at, 0, side * size * rnd(0.1, 0.55)))
  const fingers = walk(through([...wide, way.at(-1)], 8)), pts = []
  let run = 0, step = 0, reach = 0
  for (let at = size * 0.5, side = 1; at < fingers.total - size * 0.4; side = -side) {
    if (run-- <= 0) { run = Math.round(rnd(1, 4)); step = rnd(0.42, 1.25); reach = rnd(0.12, 0.34) + step * 0.2 }
    pts.push(fingers.beside(at, side * size * rnd(-0.05, 0.3), side * size * reach * rnd(0.55, 1.15)))
    at += size * step * rnd(0.75, 1.25)
  }
  return pts
}

// Trees as one line from the left foot to the right foot. x: -1 to 1 across the crown, y: 0 at the ground to 1 at the top.
// 'line' is trunk and branch, 'leaf' is the edge of a clump. The clumps stay open, so the white between them reads as light.
const TREES = {
  // wide, in layers
  broad: [
    ['line', [[-0.05, 0.12], [-0.05, 0.26], [-0.1, 0.35], [-0.24, 0.42]]],
    ['leaf', [[-0.4, 0.38], [-0.62, 0.36], [-0.86, 0.39], [-0.98, 0.46], [-0.86, 0.53], [-0.62, 0.55], [-0.4, 0.51], [-0.22, 0.47]]],
    ['leaf', [[-0.34, 0.55], [-0.58, 0.59], [-0.82, 0.6], [-0.9, 0.68], [-0.74, 0.75], [-0.5, 0.74]]],
    ['leaf', [[-0.62, 0.8], [-0.52, 0.89], [-0.28, 0.95], [0, 0.99], [0.3, 0.96], [0.54, 0.89], [0.72, 0.8], [0.88, 0.71], [0.86, 0.62], [0.66, 0.61], [0.44, 0.65]]],
    ['leaf', [[0.2, 0.71], [-0.06, 0.7], [-0.26, 0.65], [-0.1, 0.59], [0.1, 0.56]]],
    ['line', [[0.05, 0.47], [0.02, 0.38], [0.1, 0.45], [0.24, 0.5]]],
    ['leaf', [[0.44, 0.55], [0.68, 0.54], [0.92, 0.5], [0.97, 0.42], [0.76, 0.36], [0.52, 0.37], [0.3, 0.43]]],
    ['line', [[0.16, 0.38], [0.08, 0.29], [0.06, 0.12]]],
  ],
  // an umbrella on forked branches
  open: [
    ['line', [[-0.05, 0.14], [-0.06, 0.32], [-0.18, 0.42], [-0.36, 0.5]]],
    ['leaf', [[-0.56, 0.46], [-0.8, 0.45], [-0.98, 0.52], [-0.9, 0.61], [-0.72, 0.65], [-0.74, 0.74], [-0.54, 0.82], [-0.34, 0.8]]],
    ['leaf', [[-0.3, 0.9], [-0.08, 0.98], [0.18, 0.97], [0.36, 0.89], [0.56, 0.87], [0.76, 0.79], [0.74, 0.69], [0.92, 0.63], [0.98, 0.54], [0.8, 0.47], [0.56, 0.49], [0.4, 0.55]]],
    ['leaf', [[0.46, 0.64], [0.28, 0.7], [0.1, 0.65], [-0.08, 0.68], [-0.28, 0.65], [-0.34, 0.57]]],
    ['line', [[-0.2, 0.5], [-0.06, 0.42], [-0.02, 0.5], [-0.03, 0.59], [0.03, 0.5], [0.05, 0.41], [0.18, 0.47], [0.32, 0.53], [0.2, 0.42], [0.07, 0.32], [0.06, 0.14]]],
  ],
  // tall and narrow
  slim: [
    ['line', [[-0.06, 0.1], [-0.05, 0.2], [-0.2, 0.27]]],
    ['leaf', [[-0.5, 0.24], [-0.84, 0.29], [-0.9, 0.38], [-0.56, 0.42], [-0.3, 0.4]]],
    ['leaf', [[-0.6, 0.47], [-0.72, 0.56], [-0.42, 0.61], [-0.2, 0.58]]],
    ['leaf', [[-0.46, 0.67], [-0.46, 0.77], [-0.22, 0.83], [-0.16, 0.92], [0.02, 0.99], [0.16, 0.91], [0.34, 0.83], [0.28, 0.74], [0.56, 0.68], [0.52, 0.6], [0.24, 0.61]]],
    ['leaf', [[0.66, 0.54], [0.78, 0.45], [0.46, 0.42], [0.14, 0.47]]],
    ['line', [[0.03, 0.42], [0.02, 0.3], [0.09, 0.34], [0.26, 0.37]]],
    ['leaf', [[0.56, 0.37], [0.9, 0.33], [0.78, 0.25], [0.42, 0.24]]],
    ['line', [[0.18, 0.25], [0.07, 0.19], [0.07, 0.1]]],
  ],
}
/** `half` is half the width of the trunk where it stands; the ground stops at both feet (see plant). */
function tree(kind, [x, y], h, w, { size = 7, flip = 1, half = h * 0.045, feet } = {}) {
  const at = ([a, b]) => [x + flip * a * (w / 2) * rnd(0.96, 1.04), y - b * h * rnd(0.985, 1.015)]
  const [left, right] = feet ?? [[x - half, y], [x + half, y]]
  const runs = TREES[kind], pts = [flip > 0 ? left : right]
  for (const [type, way] of runs) {
    const real = way.map(at)
    pts.push(...(type === 'leaf' ? wavy(through([pts.at(-1), ...real], 8), size) : real))
  }
  pts.push(flip > 0 ? right : left)
  const line = through(pts, 4)
  return { curve: line, feet: [left, right], foot: [x, y] }
}
/** Opens the ground under every tree: the lines that met at its foot now end at the two sides of the trunk. */
function plant(lines) {
  const trees = lines.filter((l) => l.feet)
  return lines.map((l) => {
    if (l.feet || !l.curve) return l
    let pts = l.curve
    for (const { foot, feet: [a, b] } of trees) {
      if (key(pts.at(-1)) === key(foot)) pts = [...pts.filter((p) => p[0] < a[0] - 1), a]
      if (key(pts[0]) === key(foot)) pts = [b, ...pts.filter((p) => p[0] > b[0] + 1)]
    }
    return curve(pts)
  })
}
const curve = (points) => ({ curve: points })
const smooth = (points) => curve(through(points, 8))

const groups = [
  { // The ground in from the left, two garden trees
    from: [-900, 742], to: [150, 742],
    lines: [
      smooth([[-900, 742], [-640, 720], [-400, 752], [-230, 736], [-120, 742]]), smooth([[-120, 742], [-60, 748], [10, 738], [58, 742]]), smooth([[58, 742], [100, 746], [150, 742]]),
      tree('open', [-120, 742], 190, 180), tree('slim', [58, 742], 150, 74),
    ],
  },
  { // The main villa
    from: [150, 742], to: [325, 772],
    lines: [
      smooth([[150, 742], [172, 734], [192, 716]]),
      [[147, 616], [240, 555], [275, 560.8], [289, 563.2], [330, 570], [372, 577], [447, 590], [405, 585]], [[147, 616], [205, 639], [295, 669], [405, 585]], [[372, 577], [405, 585]],
      // a line of tiles
      [[147, 616], [240, 598], [330, 570]],
      // the tall tree behind the roof
      tree('broad', [282, 562], 190, 190, { feet: [[275, 560.8], [289, 563.2]] }),
      // water tanks
      [[330, 570], [330, 551], [351, 551], [351, 574]], [[351, 551], [372, 551], [372, 577]],
      // upper floor
      [[205, 639], [205, 688], [237, 696], [290, 712], [295, 698], [295, 669]],
      [[205, 688], [216, 690], [216, 645], [226, 648], [238, 652], [238, 696], [237, 696]], [[226, 648], [226, 692]],
      [[205, 639], [216, 645]], [[238, 652], [252, 656], [273, 663], [273, 706], [252, 700], [252, 656]], [[273, 706], [290, 712]],
      // gable side with its bay window and flat roof
      [[447, 590], [442, 602], [482, 613], [420, 630], [392, 622], [442, 602]], [[420, 630], [420, 665], [475, 652], [475, 616], [482, 613]], [[447, 620], [447, 658]], [[420, 637], [447, 629], [475, 621]], [[420, 630], [420, 637]],
      // balcony door
      [[343, 690], [343, 652], [369, 646], [369, 684]], [[356, 649], [356, 687]], [[343, 690], [356, 687], [369, 684]],
      // lower roof
      [[290, 712], [325, 726], [425, 690], [420, 665]], [[295, 698], [343, 690]], [[369, 684], [425, 690]], [[425, 690], [425, 750]],
      // ground floor
      [[192, 716], [192, 688], [205, 688]], [[192, 716], [235, 738], [235, 696], [237, 696]], [[235, 738], [292, 763], [290, 712]], [[292, 763], [325, 772], [325, 726]],
      [[245, 742], [245, 704], [282, 716], [282, 759]],
    ],
  },
  { // The garden pavilion
    from: [325, 772], to: [580, 890],
    lines: [
      [[325, 772], [327, 763], [388, 739], [444, 757], [386, 790], [388, 739]], [[327, 763], [386, 790]], [[327, 763], [357, 777], [388, 739]], [[388, 739], [416, 773]],
      [[340, 769], [340, 800], [392, 814], [392, 787]], [[386, 790], [392, 787]], [[392, 814], [441, 796], [441, 758], [444, 757]], [[416, 773], [416, 805]], [[340, 784], [392, 799], [441, 780]],
      [[340, 769], [327, 763]], smooth([[441, 796], [500, 844], [580, 890]]),
    ],
  },
  { // The pyramid house
    from: [580, 890], to: [727, 878],
    lines: [
      [[584, 850], [601, 854]], smooth([[580, 890], [640, 902], [696, 897], [727, 878]]),
      // roof and its glass top
      [[662, 571], [605, 626], [498, 711], [552, 782], [598, 790]], [[683, 797], [730, 803], [685, 646], [662, 571], [625, 642], [552, 782]], [[662, 571], [716, 634], [805, 722], [730, 803]],
      [[605, 626], [625, 642], [655, 645], [685, 646], [716, 634]], [[662, 571], [655, 645]], [[634, 598], [644, 612], [670, 612], [689, 602]],
      // rows of shingles
      [[571, 653], [600, 687], [702, 703], [747, 665]], [[534, 682], [578, 731], [608, 735]], [[680, 744], [716, 749], [778, 696]],
      // the opening under the roof and its balcony
      [[608, 735], [608, 731], [680, 736], [680, 744], [680, 778]], [[608, 735], [608, 768]], [[644, 733], [644, 773]],
      [[608, 768], [600, 768], [598, 790], [598, 797], [682, 806], [683, 797], [684, 778], [680, 778], [644, 773], [608, 768]], [[619, 770], [618, 799]], [[631, 772], [630, 800]], [[644, 773], [643, 802]], [[656, 775], [656, 803]], [[668, 777], [669, 805]],
      // walls
      [[498, 711], [502, 726], [502, 798], [556, 842], [584, 850]], [[552, 782], [556, 842]], [[601, 854], [682, 870], [727, 878], [730, 803]],
      [[601, 854], [602, 812], [675, 820], [675, 868], [682, 870]], [[638, 816], [638, 861]], [[675, 868], [638, 861], [601, 854]],
      [[526, 818], [526, 772], [538, 784], [538, 827]],
    ],
  },
  { // The side wing, trees, and out along the ridge
    from: [727, 878], to: [2400, 800],
    lines: [
      [[727, 878], [756, 886], [756, 838], [778, 844], [778, 890]], [[730, 803], [796, 766], [800, 822]], [[727, 878], [730, 803]], [[756, 886], [778, 890]], [[800, 822], [778, 844]], [[800, 822], [802, 892]],
      smooth([[778, 890], [802, 892], [840, 888], [888, 877]]), tree('broad', [888, 877], 190, 156, { flip: -1 }),
      smooth([[888, 877], [950, 868], [1012, 875]]), tree('slim', [1012, 875], 164, 78), smooth([[1012, 875], [1050, 877], [1088, 870]]), tree('slim', [1088, 870], 104, 56, { size: 6, flip: -1 }),
      smooth([[1088, 870], [1140, 861], [1204, 859]]), tree('open', [1204, 859], 140, 140, { size: 6.5, flip: -1 }),
      smooth([[1204, 859], [1320, 842], [1500, 850], [1760, 812], [2060, 826], [2400, 800]]),
    ],
  },
]

const len = (pts) => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)
/** A hand never rules a line: straight parts get a slight bow and tremble. */
function hand([a, b]) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / 16)), nx = -(b[1] - a[1]) / (l || 1), ny = (b[0] - a[0]) / (l || 1), bow = rnd(-1, 1) * Math.min(1.6, l / 45)
  return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, o = k && k < n ? Math.sin(t * Math.PI) * bow + rnd(-0.35, 0.35) : 0; return [a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o] })
}

/** A point of one line that lies on another line cuts that line in two, so every meeting point is a place to turn. */
function edgesOf(lines) {
  const straight = [], curved = []
  for (const line of lines) { if (line.curve) curved.push(line.curve); else for (let i = 1; i < line.length; i++) straight.push([line[i - 1], line[i]]) }
  const joints = [...straight.flat(), ...curved.flatMap((c) => [c[0], c.at(-1)])]
  const out = new Map()
  for (const [a, b] of straight) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const on = joints.map((p) => ({ p, t: ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l })).filter(({ p, t }) => t > 0.02 && t < 0.98 && Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l < 2.2).sort((m, n) => m.t - n.t)
    const stops = [a, ...on.map(({ p }) => p), b].filter((p, i, all) => !i || key(p) !== key(all[i - 1]))
    for (let i = 1; i < stops.length; i++) { const id = [key(stops[i - 1]), key(stops[i])].sort().join('|'); if (!out.has(id)) out.set(id, hand([stops[i - 1], stops[i]])) }
  }
  return [...out.values(), ...curved].map((pts) => ({ pts, a: key(pts[0]), b: key(pts.at(-1)), l: len(pts) }))
}

function route({ from, to, lines }, name) {
  const edges = edgesOf(plant(lines)), start = key(from), end = key(to), near = {}
  edges.forEach((e, i) => { (near[e.a] ??= []).push(i); (near[e.b] ??= []).push(i) })
  const paths = (source) => {
    const dist = { [source]: 0 }, via = {}, open = new Set([source])
    while (open.size) { const at = [...open].reduce((m, n) => (dist[n] < dist[m] ? n : m)); open.delete(at); for (const i of near[at]) { const e = edges[i], next = e.a === at ? e.b : e.a, d = dist[at] + e.l; if (d < (dist[next] ?? Infinity)) { dist[next] = d; via[next] = [i, at]; open.add(next) } } }
    return { dist, via }
  }
  const reach = paths(start).dist, lost = Object.keys(near).filter((n) => !(n in reach))
  if (lost.length) throw new Error(`group ${name}: not joined to the line: ${lost.join('  ')}`)
  // Every crossing needs an even number of lines, except the two ends: pair the odd ones and go over the shortest way between them twice.
  const odd = Object.keys(near).filter((n) => (near[n].reduce((c, i) => c + (edges[i].a === n) + (edges[i].b === n), 0) + (n === start) + (n === end)) % 2)
  const from_ = Object.fromEntries(odd.map((n) => [n, paths(n)]))
  let pairs = [], left = [...odd]
  while (left.length) { let best = null; for (let i = 0; i < left.length; i++) for (let j = i + 1; j < left.length; j++) { const d = from_[left[i]].dist[left[j]]; if (!best || d < best[0]) best = [d, left[i], left[j]] } pairs.push([best[1], best[2]]); left = left.filter((n) => n !== best[1] && n !== best[2]) }
  const D = (a, b) => from_[a].dist[b]
  for (let better = true; better;) { better = false; for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) { const [a, b] = pairs[i], [c, d] = pairs[j], now = D(a, b) + D(c, d); if (D(a, c) + D(b, d) < now - 0.01) { pairs[i] = [a, c]; pairs[j] = [b, d]; better = true } else if (D(a, d) + D(b, c) < now - 0.01) { pairs[i] = [a, d]; pairs[j] = [b, c]; better = true } } }
  const all = edges.map((_, i) => i)
  for (const [a, b] of pairs) for (let n = b; n !== a;) { const [i, back] = from_[a].via[n]; all.push(i); n = back }
  // Walk it
  const todo = {}
  all.forEach((i, id) => { for (const n of [edges[i].a, edges[i].b]) (todo[n] ??= []).push(id) })
  const used = new Set(), stack = [[start, null, null]], walk = []
  while (stack.length) {
    const [at] = stack.at(-1), list = todo[at]
    while (list.length && used.has(list.at(-1))) list.pop()
    if (!list.length) { walk.push(stack.pop()); continue }
    const id = list.pop(); used.add(id)
    const e = edges[all[id]]; stack.push([e.a === at ? e.b : e.a, e, at])
  }
  walk.reverse()
  console.log(name, 'lines', Math.round(edges.reduce((s, e) => s + e.l, 0)), 'drawn', Math.round(all.reduce((s, i) => s + edges[i].l, 0)))
  if (walk[0][0] !== start || walk.at(-1)[0] !== end) throw new Error('ends')
  return walk.slice(1).flatMap(([, e, back]) => (e.a === back ? e.pts : [...e.pts].reverse()).slice(1))
}

// Steps from point to point in tenths, which is shorter to write than places
const text = (pts) => {
  let at = pts[0].map((v) => Math.round(v * 10))
  let out = `M${at[0] / 10} ${at[1] / 10}l`
  for (const p of pts.slice(1)) { const next = p.map((v) => Math.round(v * 10)), step = next.map((v, c) => String((v - at[c]) / 10).replace(/^(-?)0\./, '$1.')); if (step[0] === '0' && step[1] === '0') continue; out += step.map((v) => (v[0] === '-' ? v : ` ${v}`)).join(''); at = next }
  return out.replace('l ', 'l')
}
const d = text([groups[0].from, ...groups.flatMap(route)])
fs.writeFileSync('src/data/villaLine.js', `// Written by scripts/villa-line.mjs. One unbroken line.
// The villa, traced from /images/about-aerial.jpg
export const villaLine = '${d}'
`)
console.log('bytes', d.length)
if (process.argv[2]) {
  const { default: sharp } = await import('sharp')
  const draw = (path, box, file) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="1950"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="#fff"/><path d="${path}" fill="none" stroke="#1f3d2b" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`)).png().toFile(file)
  await draw(d, [-260, 350, 1560, 570], `${process.argv[2]}/line.png`)
}
