// PROJECT MIURA geometry core. Plain TypeScript (no imports) so that the same code runs in the browser and in `npm test`.
// Convention (identical to the project and to data-pipeline/miura_lib.py): vertex (i, j), i = 0..C along x, j = 0..R along y,
//   x = i s,  y = j u + t (i mod 2),  z = v (j mod 2);  the cell side of every facet faces +z.

export type Params = { a: number; b: number; alphaDeg: number; R: number; C: number; T: number; g: number; betaDeg: number; ell: number }
export const R1P: Params = { a: 25, b: 30, alphaDeg: 56, R: 4, C: 8, T: 1, g: 0.5, betaDeg: 70, ell: 0.1 }
export const G0 = 1361
export const ETA = 0.28
const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

export function cell(thDeg: number, p: Params = R1P) {
  const th = rad(thDeg), al = rad(p.alphaDeg)
  const u = p.b * Math.cos(th), v = p.b * Math.sin(th), t = (p.a * Math.cos(al)) / Math.cos(th)
  const s = p.a * Math.sqrt(Math.max(0, 1 - (Math.cos(al) / Math.cos(th)) ** 2))
  return { u, v, t, s }
}
export function extents(thDeg: number, p: Params = R1P) {
  const { u, v, t, s } = cell(thDeg, p)
  return { W: p.C * s, L: p.R * u + t, H: v }
}
export function facetTiltDeg(thDeg: number, p: Params = R1P) { return deg(Math.asin(Math.sin(rad(thDeg)) / Math.sin(rad(p.alphaDeg)))) }
export function creaseAnglesDeg(thDeg: number, p: Params = R1P) {
  const th = rad(thDeg), al = rad(p.alphaDeg)
  return { rhoA: deg(2 * Math.asin(Math.sin(th) / Math.sin(al))), rhoB: deg(2 * Math.asin(Math.min(1, Math.tan(th) / Math.tan(al)))) }
}
export function totalArea(p: Params = R1P) { return p.R * p.C * p.a * p.b * Math.sin(rad(p.alphaDeg)) }

export type V3 = [number, number, number]
export function vertices(thDeg: number, p: Params = R1P): V3[][] {
  const { u, v, t, s } = cell(thDeg, p)
  const P: V3[][] = []
  for (let i = 0; i <= p.C; i++) { const col: V3[] = []; for (let j = 0; j <= p.R; j++) col.push([i * s, j * u + t * (i % 2), v * (j % 2)]); P.push(col) }
  return P
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V3) => Math.hypot(a[0], a[1], a[2])
const unit = (a: V3): V3 => mul(a, 1 / norm(a))

export type Facet = { q: [V3, V3, V3, V3]; n: V3; area: number }
export function facets(thDeg: number, p: Params = R1P): Facet[] {
  const P = vertices(thDeg, p); const out: Facet[] = []
  for (let i = 0; i < p.C; i++) for (let j = 0; j < p.R; j++) {
    const q: [V3, V3, V3, V3] = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]
    let n = cross(sub(q[1], q[0]), sub(q[3], q[0])); const area = norm(n); n = mul(n, 1 / area); if (n[2] < 0) n = mul(n, -1)
    out.push({ q, n, area })
  }
  return out
}

/** Local frame of every facet at fold angle thDeg (same order as facets(): column i outer, row j inner). Columns f1, f2, n and origin q0 give the 4 x 4 pose of the CAD facet solid. */
export type Frame = { q0: V3; f1: V3; f2: V3; n: V3 }
export function facetFrames(thDeg: number, p: Params = R1P): Frame[] {
  return facets(thDeg, p).map((f) => { const f1 = unit(sub(f.q[1], f.q[0])); return { q0: f.q[0], f1, f2: cross(f.n, f1), n: f.n } })
}

/** Closed-form thick-panel fold limit (correction workflow section 4.1). Hinge axis on the top face, land l, bevel beta from the panel normal. */
export function thickLimit(p: Params = R1P) {
  const al = rad(p.alphaDeg), beta = rad(p.betaDeg)
  const xb = p.g / 2 + (p.T - p.ell) * Math.tan(beta)
  const aB = Math.atan(p.T / xb), aL = p.ell > 0 ? Math.atan(p.ell / (p.g / 2)) : 0
  const rho = Math.PI - 2 * Math.max(aB, aL)
  const zig = deg(Math.asin(Math.sin(al) * Math.sin(rho / 2)))
  const str = deg(Math.atan(Math.tan(al) * Math.sin(rho / 2)))
  return { limitDeg: Math.min(zig, str), zigzagDeg: zig, straightDeg: str, rhoDeg: deg(rho), governing: aL > aB ? 'land-bottom corner' : 'back-face corner' }
}

// ---- 2-D helpers for the thick-panel solid ----
type P2 = [number, number]
function insetConvex(poly: P2[], d: number): P2[] {
  let A = 0; for (let k = 0; k < poly.length; k++) { const [x1, y1] = poly[k], [x2, y2] = poly[(k + 1) % poly.length]; A += x1 * y2 - x2 * y1 }
  const pts = A < 0 ? [...poly].reverse() : poly // counter-clockwise
  const lines = pts.map((p, k) => {
    const q = pts[(k + 1) % pts.length]; const dx = q[0] - p[0], dy = q[1] - p[1]; const L = Math.hypot(dx, dy)
    const nx = -dy / L, ny = dx / L // inward normal for CCW
    return { px: p[0] + nx * d, py: p[1] + ny * d, dx: dx / L, dy: dy / L }
  })
  return lines.map((l1, k) => {
    const l0 = lines[(k + lines.length - 1) % lines.length]
    const det = l0.dx * -l1.dy - -l1.dx * l0.dy
    const t = ((l1.px - l0.px) * -l1.dy - -l1.dx * (l1.py - l0.py)) / det
    return [l0.px + l0.dx * t, l0.py + l0.dy * t] as P2
  })
}

/** Triangles (flat arrays of xyz) for one thick facet: top (cell side), land + bevel sides, back face. Coordinates in array space. */
export function thickFacetTriangles(f: Facet, p: Params = R1P) {
  const { q, n } = f
  const f1 = unit(sub(q[1], q[0])); const f2 = cross(n, f1)
  const poly2: P2[] = q.map((x) => [dot(sub(x, q[0]), f1), dot(sub(x, q[0]), f2)] as P2)
  const top = insetConvex(poly2, p.g / 2)
  const back = insetConvex(poly2, p.g / 2 + (p.T - p.ell) * Math.tan(rad(p.betaDeg)))
  const to3 = (pt: P2, depth: number): V3 => add(add(q[0], add(mul(f1, pt[0]), mul(f2, pt[1]))), mul(n, -depth))
  const T = p.T, l = Math.min(p.ell, p.T)
  const topTri: number[] = [], sideTri: number[] = [], backTri: number[] = []
  const push = (arr: number[], ...v: V3[]) => { for (const x of v) arr.push(x[0], x[1], x[2]) }
  const tp = top.map((x) => to3(x, 0)), lp = top.map((x) => to3(x, l)), bp = back.map((x) => to3(x, T))
  // Orientation: make top face normal = +n (cell side up)
  const m = top.length
  const orient = (a: V3, b: V3, c: V3) => dot(cross(sub(b, a), sub(c, a)), n) >= 0
  const fan = (arr: number[], pts: V3[], up: boolean) => {
    for (let k = 1; k < pts.length - 1; k++) {
      const a = pts[0], b = pts[k], c = pts[k + 1]
      if (orient(a, b, c) === up) push(arr, a, b, c); else push(arr, a, c, b)
    }
  }
  fan(topTri, tp, true); fan(backTri, bp, false)
  const quad = (arr: number[], a: V3, b: V3, c: V3, d: V3, outward: V3) => {
    const nn = cross(sub(b, a), sub(c, a)); if (dot(nn, outward) >= 0) { push(arr, a, b, c, a, c, d) } else { push(arr, a, c, b, a, d, c) }
  }
  const cen = (pts: V3[]): V3 => mul(pts.reduce((s, x) => add(s, x), [0, 0, 0] as V3), 1 / pts.length)
  const ctr = cen([...tp, ...bp])
  for (let k = 0; k < m; k++) {
    const k2 = (k + 1) % m
    if (l > 0) quad(sideTri, tp[k], tp[k2], lp[k2], lp[k], sub(add(tp[k], tp[k2]), mul(ctr, 2)))
    quad(sideTri, lp[k], lp[k2], bp[k2], bp[k], sub(add(lp[k], lp[k2]), mul(ctr, 2)))
  }
  return { top: topTri, side: sideTri, back: backTri }
}

export function projectedAreaOnBaseMm2(thDeg: number, p: Params = R1P) { return facets(thDeg, p).reduce((s, f) => s + f.area * Math.abs(f.n[2]), 0) }
export function idealPowerNormalW(thDeg: number, p: Params = R1P) { return projectedAreaOnBaseMm2(thDeg, p) * 1e-6 * G0 * ETA }
