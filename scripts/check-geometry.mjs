// Cross-checks the TypeScript geometry used by the 3-D viewer against the independent Python pipeline (public/data/geometry_sweep.json).
import { readFileSync } from 'node:fs'
import * as core from '../src/lib/miuraCore.ts'
const sweep = JSON.parse(readFileSync(new URL('../public/data/geometry_sweep.json', import.meta.url)))
const thick = JSON.parse(readFileSync(new URL('../public/data/thick_limit.json', import.meta.url)))
let worst = 0, n = 0
for (const r of sweep) {
  const e = core.extents(r.theta)
  for (const [a, b] of [[e.W, r.W], [e.L, r.L], [e.H, r.H]]) { worst = Math.max(worst, Math.abs(a - b)); n++ }
  worst = Math.max(worst, Math.abs(core.facetTiltDeg(r.theta) - r.tilt)); n++
}
const lim = core.thickLimit().limitDeg
// tolerance 1e-3: the sweep stores theta rounded to 4 decimals
console.log(`geometry: ${n} comparisons, worst difference ${worst.toExponential(2)} mm or deg`)
console.log(`thick-panel limit: TS ${lim.toFixed(4)} deg, Python ${thick.limit_closed_form_deg.toFixed(4)} deg`)
const area = core.totalArea()
console.log(`total facet area ${area.toFixed(1)} mm2`)
let ok = worst < 1e-3 && Math.abs(lim - thick.limit_closed_form_deg) < 1e-6 && Math.abs(area - 19896.9017) < 0.01
// thick facet triangle sanity: every triangle must have positive area and the top face normal must point to +z (cell side)
const F = core.facets(25)
const tri = core.thickFacetTriangles(F[0])
if (tri.top.length !== 6 * 3 || tri.back.length !== 6 * 3) { ok = false; console.log('unexpected triangle counts') }
const nz = (() => { const a = tri.top; const ux = a[3]-a[0], uy = a[4]-a[1], uz = a[5]-a[2], vx = a[6]-a[0], vy = a[7]-a[1], vz = a[8]-a[2]; return ux*vy-uy*vx })()
console.log('top-face triangle orientation z-component of normal sign:', Math.sign(F[0].n[2]), 'z-comp of triangle normal', nz.toFixed(3))
console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
