/*
 * The camera path of the scroll flight on the home page. Everything is a smooth curve of `u`, the screens scrolled
 * (0 = the stage touches the bottom of the window, 1 = it is pinned, 7 = it lets go).
 */
export const SCREENS = 7

/** A curve through the points that never overshoots and never changes speed suddenly (monotone cubic). */
export function curve(xs, ys) {
  const n = xs.length
  const slope = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]))
  const tangent = xs.map((_, i) => {
    if (i === 0 || i === n - 1 || slope[i - 1] * slope[i] <= 0) return 0
    return 2 / (1 / slope[i - 1] + 1 / slope[i])
  })
  return (x) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0
    while (x > xs[i + 1]) i++
    const w = xs[i + 1] - xs[i], p = (x - xs[i]) / w, q = 1 - p
    return ys[i] * q * q * (1 + 2 * p) + ys[i + 1] * p * p * (3 - 2 * p) + w * p * q * (tangent[i] * q - tangent[i + 1] * p)
  }
}

/** Seconds into the drone clip. */
export const clipTime = curve([1.95, 3, 3.9, 4.5, 5.5, 6.2, 6.95], [0, 6.5, 15.1, 16.3, 21, 23, 24])
/** How far the picture is pushed down, in heights of the plate: up at the peaks, down at the villa, up again. */
export const tiltWide = curve([1.45, 3.9, 4.5, 6.2], [0.1, -0.548, -0.548, 0.081])
export const tiltTall = curve([1.2, 2.4], [0.05, 0])
/** 1 = close on Machhapuchhre, 0 = the whole picture, for the villa. */
export const zoomIn = curve([1.6, 3.7, 4.6, 6.3], [1, 0, 0, 1])
