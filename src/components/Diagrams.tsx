import { R1P, cell, thickLimit, vertices } from '../lib/miuraCore'

const INK = '#e9f0f7', MUTE = '#93a4b8', CY = '#36C5E8', AM = '#F0B45A', PANEL = '#182538', RULE = '#3a516d'
const rad = (d: number) => (d * Math.PI) / 180

/** Flat crease pattern of the 4 x 8 array (theta = 0), drawn from the same vertex function the 3D viewer uses. */
export function CreasePattern() {
  const P = vertices(0)
  const { C, R } = R1P
  const W = 165.81 + 4, Ht = 133.98 + 4
  const sc = 4.6, m = 26
  const X = (x: number) => m + x * sc, Y = (y: number) => m + (Ht - y) * sc
  const quads: string[] = []
  const straight: string[] = [], zig: string[] = []
  for (let i = 0; i <= C; i++) for (let j = 0; j < R; j++) straight.push(`M${X(P[i][j][0])} ${Y(P[i][j][1])}L${X(P[i][j + 1][0])} ${Y(P[i][j + 1][1])}`)
  for (let i = 0; i < C; i++) for (let j = 0; j <= R; j++) zig.push(`M${X(P[i][j][0])} ${Y(P[i][j][1])}L${X(P[i + 1][j][0])} ${Y(P[i + 1][j][1])}`)
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) quads.push([P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]].map((p) => `${X(p[0])},${Y(p[1])}`).join(' '))
  const o = P[0][0], p1 = P[1][0], p3 = P[0][1]
  return (
    <svg viewBox={`0 0 ${m * 2 + W * sc} ${m * 2 + Ht * sc + 4}`} role="img" aria-label="Flat crease pattern of the four by eight Miura-ori array, with straight and zigzag crease families marked" className="w-full h-auto">
      <title>Flat crease pattern, 4 rows by 8 columns of parallelogram facets</title>
      {quads.map((q, k) => <polygon key={k} points={q} fill={PANEL} stroke="none" />)}
      <path d={zig.join('')} stroke={CY} strokeWidth="2" fill="none" />
      <path d={straight.join('')} stroke={AM} strokeWidth="2" fill="none" />
      <g fill={INK} fontSize="15" fontFamily="IBM Plex Mono, monospace">
        <text x={X(p1[0] * 0.5) + 6} y={Y(p1[1] * 0.5) + 20} fill={CY}>a = 25 mm</text>
        <text x={X(0) - 4} y={Y(p3[1] * 0.5)} textAnchor="end" fill={AM} transform={`rotate(-90 ${X(0) - 8} ${Y(p3[1] * 0.5)})`}>b = 30 mm</text>
        <path d={`M${X(o[0]) + 44} ${Y(o[1]) - 0}A44 44 0 0 0 ${X(o[0]) + 44 * Math.cos(rad(56))} ${Y(o[1]) - 44 * Math.sin(rad(56))}`} fill="none" stroke={INK} strokeWidth="1.2" />
        <text x={X(o[0]) + 54} y={Y(o[1]) - 14}>α 56°</text>
      </g>
      <g fontSize="14" fill={MUTE}>
        <line x1={m} y1={m * 2 + Ht * sc - 6} x2={m + 20 * sc} y2={m * 2 + Ht * sc - 6} stroke={MUTE} />
        <text x={m + 20 * sc + 8} y={m * 2 + Ht * sc - 2}>20 mm</text>
      </g>
    </svg>
  )
}

/** Side profile (y-z) of one column of the zero-thickness model, with the cell dimensions u, v marked for theta = 30 deg. */
export function ProfileDiagram() {
  const theta = 30
  const { u, v } = cell(theta)
  const sc = 4.2, x0 = 30, y0 = 150
  const pt = (j: number): [number, number] => [x0 + j * u * sc, y0 - (j % 2) * v * sc]
  const pts = [0, 1, 2, 3, 4].map(pt)
  const d = pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
  return (
    <svg viewBox="0 0 520 190" className="w-full h-auto max-w-[520px]" role="img" aria-label="Side profile of one column at theta equals 30 degrees, showing edge length b, its projections u and v, and the fold angle theta">
      <title>Side profile at θ = 30°</title>
      <path d={d} stroke={AM} strokeWidth="2.4" fill="none" />
      {pts.map((p, k) => <circle key={k} cx={p[0]} cy={p[1]} r="3.5" fill={AM} />)}
      <line x1={pts[0][0]} y1={y0} x2={pts[4][0]} y2={y0} stroke={RULE} strokeDasharray="4 4" />
      <line x1={pts[1][0]} y1={pts[1][1]} x2={pts[1][0]} y2={y0} stroke={CY} strokeWidth="1.5" />
      <line x1={pts[0][0]} y1={y0 + 12} x2={pts[1][0]} y2={y0 + 12} stroke={CY} strokeWidth="1.5" />
      <g fontFamily="IBM Plex Mono, monospace" fontSize="14" fill={INK}>
        <text x={(pts[0][0] + pts[1][0]) / 2} y={y0 + 30} textAnchor="middle" fill={CY}>u = b cos θ</text>
        <text x={pts[1][0] + 8} y={(pts[1][1] + y0) / 2 + 4} fill={CY}>v = b sin θ</text>
        <text x={pts[0][0] + 28} y={y0 - 8}>θ</text>
        <text x={(pts[0][0] + pts[1][0]) / 2 - 38} y={(pts[0][1] + pts[1][1]) / 2 - 8} fill={AM}>b</text>
      </g>
      <path d={`M${pts[0][0] + 42} ${y0}A42 42 0 0 0 ${pts[0][0] + 42 * Math.cos(rad(theta))} ${y0 - 42 * Math.sin(rad(theta))}`} fill="none" stroke={INK} strokeWidth="1.2" />
    </svg>
  )
}

/** Cross-section through a hinge, flat and at the closed limit. Drawn to scale for the R1' placeholder values. */
export function ThickSection() {
  const { T, g, betaDeg, ell } = R1P
  const lim = thickLimit()
  const beta = rad(betaDeg)
  const xb = g / 2 + (T - ell) * Math.tan(beta)
  const aL = Math.atan(ell / (g / 2)), aB = Math.atan(T / xb)
  const delta = Math.PI / 2 - Math.max(aL, aB) // each panel's rotation at the limit (from flat)
  const Xend = 3.4
  const poly = (dlt: number, sign: 1 | -1, sc: number, ox: number, oy: number) => {
    const loc: [number, number][] = [[g / 2, 0], [g / 2, ell], [xb, T], [Xend, T], [Xend, 0]]
    return loc.map(([x, d]) => {
      const xr = x * Math.cos(dlt) - d * Math.sin(dlt), yr = x * Math.sin(dlt) + d * Math.cos(dlt)
      return `${(ox + sign * xr * sc).toFixed(2)},${(oy + yr * sc).toFixed(2)}`
    }).join(' ')
  }
  const sc = 105, ox = 430, oy = 64
  const txt = { fontFamily: 'IBM Plex Mono, monospace', fontSize: 14 } as const
  const flat = (
    <svg viewBox="0 0 900 250" className="w-full h-auto max-w-[900px]" role="img" aria-label="Hinge cross-section with the panels flat, showing thickness T, hinge gap g, land l and back bevel beta">
      <title>Hinge cross-section, flat</title>
      <polygon points={poly(0, 1, sc, ox, oy)} fill={PANEL} stroke={CY} strokeWidth="1.6" />
      <polygon points={poly(0, -1, sc, ox, oy)} fill={PANEL} stroke={CY} strokeWidth="1.6" />
      <line x1="40" y1={oy} x2="860" y2={oy} stroke={AM} strokeDasharray="3 4" strokeWidth="1" />
      <g {...txt} fill={INK}>
        <text x={ox} y="34" textAnchor="middle" fill={AM}>gap g = {g} mm</text>
        <text x={ox - Xend * sc} y="34" fill={MUTE}>cell side (top)</text>
        <text x={ox + Xend * sc} y={oy + T * sc + 26} textAnchor="end" fill={MUTE}>back face</text>
        <text x={ox + Xend * sc + 40} y={oy + (T * sc) / 2 + 5}>T = {T} mm</text>
        <text x={ox - 10} y="226" textAnchor="end" fill={AM}>land ℓ = {ell} mm</text>
        <text x="880" y="226" textAnchor="end" fill={CY}>bevel β = {betaDeg}° from the panel normal</text>
      </g>
      <line x1={ox - 6} y1="212" x2={ox + (g / 2) * sc + 3} y2={oy + (ell * sc) / 2 + 2} stroke={AM} strokeWidth="1" />
      <line x1={ox + (xb / 2 + 0.25) * sc + 20} y1="212" x2={ox + ((g / 2 + xb) / 2) * sc} y2={oy + ((ell + T) / 2) * sc + 3} stroke={CY} strokeWidth="1" />
      <line x1={ox + Xend * sc + 24} y1={oy} x2={ox + Xend * sc + 24} y2={oy + T * sc} stroke={INK} strokeWidth="1" />
    </svg>
  )
  const sc2 = 80, oy2 = 86
  const cx = ox + ((g / 2) * Math.cos(delta) - ell * Math.sin(delta)) * sc2, cy = oy2 + ((g / 2) * Math.sin(delta) + ell * Math.cos(delta)) * sc2
  const folded = (
    <svg viewBox="0 0 900 400" className="w-full h-auto max-w-[900px]" role="img" aria-label="Hinge cross-section at the fold limit, with the land-bottom corners of the two panels touching">
      <title>Hinge cross-section at the fold limit</title>
      <polygon points={poly(delta, 1, sc2, ox, oy2)} fill={PANEL} stroke={CY} strokeWidth="1.6" />
      <polygon points={poly(delta, -1, sc2, ox, oy2)} fill={PANEL} stroke={CY} strokeWidth="1.6" />
      <circle cx={cx} cy={cy} r="9" fill="none" stroke={AM} strokeWidth="2" />
      <line x1={cx + 10} y1={cy + 6} x2={cx + 110} y2={cy + 40} stroke={AM} />
      <g {...txt}>
        <text x={cx + 116} y={cy + 45} fill={AM}>land-bottom corners touch (sets the limit)</text>
        <text x="20" y="26" fill={MUTE}>At the limit each panel has turned {(delta * 180 / Math.PI).toFixed(1)}° from flat, so the crease is folded by ρ = {lim.rhoDeg.toFixed(1)}°.</text>
        <text x="20" y="48" fill={MUTE}>Back faces face each other; the bevel keeps their corners clear.</text>
      </g>
    </svg>
  )
  return <div className="my-6 bg-bg2 border border-rule p-3">{flat}{folded}</div>
}
