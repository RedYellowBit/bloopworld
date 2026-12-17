import { stops } from '../navigation'
import { hills, lamps, trees, radius, crossings } from './Island'

// The taxi is a circle moving in XZ. Every obstacle is fixed.
const taxiRadius = 0.79
const circles = [
  ...[...trees, ...lamps].map(([x, z]) => [x, z, 0.27]),
  ...Array.from({ length: 128 }, (_, i) => {
    const angle = (i * Math.PI) / 64,
      r = radius(angle)
    return [18.6 * r * Math.cos(angle), 13.5 * r * Math.sin(angle), 0.62]
  }),
]
function rect(x: number, z: number, w: number, h: number, angle = 0) {
  return { x, z, w, h, c: Math.cos(angle), s: Math.sin(angle) }
}
const boxes = [
  ...hills
    .filter(([, , , h]) => h > 0.7)
    .map(([x, z, w]) => rect(x, z, w * 0.74, w * 0.47)),
  ...stops.map(({ x, z }) => rect(x, z, 2.53, 1.93, -x * 0.021)),
  ...[-13.5, ...crossings].map((z, i) => {
    const start = i ? z + 1.35 : z,
      end = i === crossings.length ? 13.5 : crossings[i] - 1.35
    return rect(-6.3, (start + end) / 2, 0.97, (end - start) / 2)
  }),
]
type Point = { x: number; z: number }
function push(p: Point, x: number, z: number, r: number) {
  const d2 = x * x + z * z
  if (d2 >= r * r || !d2) return
  const k = r / Math.sqrt(d2) - 1
  p.x += k * x
  p.z += k * z
}
export function move(p: Point, dx: number, dz: number) {
  // Substeps stay smaller than the taxi radius even at low frame rates.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.16))
  for (let i = 0; i < steps; i++) {
    p.x += dx / steps
    p.z += dz / steps
    for (const [x, z, r] of circles) push(p, p.x - x, p.z - z, r + taxiRadius)
    for (const { x, z, c, s, w, h } of boxes) {
      const u = (p.x - x) * c - (p.z - z) * s,
        v = (p.z - z) * c + (p.x - x) * s
      const a = u - Math.max(-w, Math.min(w, u)),
        b = v - Math.max(-h, Math.min(h, v))
      push(p, a * c + b * s, b * c - a * s, taxiRadius)
    }
  }
}
