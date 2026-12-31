'use client'

import { useRef, useState } from 'react'

/*
 * A list of icons with their names in two columns; the icons swell towards the pointer.
 * Adapted from the "Magnifying dock" of Bencho, https://bencho.dev/blocks/dock
 *
 * MIT License. Copyright (c) 2026 Lorenzo Cabra
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
 * to permit persons to whom the Software is furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of
 * the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
 * NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
 * EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN
 * ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
 * OTHER DEALINGS IN THE SOFTWARE.
 */
const MAGNIFY = 1.4
const SPREAD = 2

/** `items`: [{ label, Icon }], read across, two to a row. */
export default function IconDock({ items, label }) {
  const list = useRef(null)
  const [at, setAt] = useState(null)

  const nearest = (clientX, clientY) => {
    let best = 0
    let gap = Infinity
    ;[...list.current.children].forEach((item, index) => {
      const box = item.getBoundingClientRect()
      const distance = Math.hypot(clientX - (box.left + box.width / 2), clientY - (box.top + box.height / 2))
      if (distance < gap) { gap = distance; best = index }
    })
    return best
  }

  return (
    <ul ref={list} aria-label={label} className="dock" onPointerMove={(event) => event.pointerType === 'mouse' && setAt(nearest(event.clientX, event.clientY))} onPointerLeave={() => setAt(null)}>
      {items.map(({ label: name, Icon }, index) => {
        const distance = at === null ? 99 : Math.hypot((index >> 1) - (at >> 1), (index % 2) - (at % 2))
        const pull = distance > SPREAD ? 0 : (1 + Math.cos((Math.PI * distance) / (SPREAD + 1))) / 2
        return (
          <li key={name} className="dock-item">
            <span className="dock-glyph" style={{ transform: `scale(${1 + (MAGNIFY - 1) * pull})` }}><Icon className="h-5 w-5" aria-hidden="true" /></span>
            {name}
          </li>
        )
      })}
    </ul>
  )
}
