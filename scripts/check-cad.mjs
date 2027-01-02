// Cross-checks the browser kinematics (src/lib/miuraCore.ts) and the design data against the CAD build:
//   1. every facet pose (origin and axes) and every vertex at the four CAD fold states equals the pose exported from CadQuery (tests/fixtures/poses_<key>.json);
//   2. the closed-form thick-panel limit in TypeScript equals the limit stored for the design, and the CAD limit check brackets it;
//   3. the CAD facet solids reproduce the analytic panel volume and the pattern area;
//   4. the model files the viewer loads (public/models) are consistent with the design data.
import { existsSync, readFileSync } from 'node:fs'
import * as core from '../src/lib/miuraCore.ts'
const j = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'))
const D = j('public/data/site_designs.json')
let bad = 0, checks = 0
const fail = (m) => { console.error('FAIL', m); bad++ }
const ok = (c, m) => { checks++; if (!c) fail(m) }
const KEYS = ['R1p', 'R2', 'RA', 'RC', 'R0']
for (const key of KEYS) {
  const d = D.designs.find((x) => x.key === key)
  const p = { a: d.a, b: d.b, alphaDeg: d.alpha, R: d.R, C: d.C, T: d.T, g: d.g, betaDeg: d.beta, ell: d.ell }
  const fx = `tests/fixtures/poses_${key}.json`
  ok(existsSync(fx), `${fx} missing`)
  const F = j(fx); let worstPose = 0, worstVert = 0, nPose = 0
  for (const th of F.thetas) {
    const poses = F.facets[th.toFixed(6)], fr = core.facetFrames(th, p), verts = F.verts[th.toFixed(6)], P = core.vertices(th, p)
    for (let i = 0; i < p.C; i++) for (let jj = 0; jj < p.R; jj++) {
      const m = poses[`${i},${jj}`], f = fr[i * p.R + jj]
      const mine = [...f.f1, 0, ...f.f2, 0, ...f.n, 0, ...f.q0, 1]
      for (let k = 0; k < 16; k++) { worstPose = Math.max(worstPose, Math.abs(mine[k] - m[k])); nPose++ }
    }
    let n = 0
    for (let i = 0; i <= p.C; i++) for (let jj = 0; jj <= p.R; jj++) { const v = verts[n++]; for (let k = 0; k < 3; k++) worstVert = Math.max(worstVert, Math.abs(P[i][jj][k] - v[k])) }
  }
  ok(worstPose < 1e-9 && worstVert < 1e-9, `${key}: TS poses differ from CAD poses (pose ${worstPose.toExponential(2)}, vertex ${worstVert.toExponential(2)})`)
  const lim = core.thickLimit(p).limitDeg
  ok(Math.abs(lim - d.theta_lim) < 1e-6, `${key}: TS thick-panel limit ${lim} vs data ${d.theta_lim}`)
  ok(Math.abs(core.totalArea(p) - d.A) < 1e-6, `${key}: pattern area ${core.totalArea(p)} vs ${d.A}`)
  const v = j(`cad/verification/${key}.json`)
  ok(v.limit_check.limit_minus_0p05.max_common_volume_mm3 < 1e-6, `${key}: CAD shows overlap below the limit`)
  if (key !== 'R0') ok(v.limit_check.limit_plus_0p30.max_common_volume_mm3 > 1e-4, `${key}: CAD shows no overlap above the limit`)
  ok(v.states.stowed.interference.max_common_volume_mm3 < 1e-6, `${key}: CAD interference at stow`)
  ok(Math.abs(v.cad_vs_python.volume_diff_pct) < 0.01, `${key}: CAD volume differs ${v.cad_vs_python.volume_diff_pct}% from the analytic volume`)
  ok(Math.abs(v.cad_vs_python.top_area_diff_pct) < 0.01, `${key}: CAD top area differs from the analytic value`)
  ok(v.cad_vs_python.facets_cad === d.R * d.C, `${key}: CAD facet count`)
  const m = j(`public/models/${key}.json`)
  ok(m.facets.length === d.R * d.C, `${key}: model facet list length`)
  ok(m.types.every((t) => existsSync(new URL(`../public/models/${t.glb}`, import.meta.url))), `${key}: a facet GLB is missing`)
  ok(Math.abs(m.theta_stow - d.theta_stow) < 1e-9 && Math.abs(m.theta_lim - d.theta_lim) < 1e-9, `${key}: model angles differ from data`)
  const e = core.extents(d.theta_stow, p)
  ok(Math.abs(e.W - d.W) < 1e-6 && Math.abs(e.L - d.L) < 1e-6, `${key}: stowed extents differ from the data`)
  console.log(`${key}: poses ${nPose} numbers (worst ${worstPose.toExponential(1)}), vertices (worst ${worstVert.toExponential(1)}), limit ${lim.toFixed(4)} deg, CAD volume diff ${v.cad_vs_python.volume_diff_pct.toFixed(4)} %`)
}
console.log(`cad: ${checks} checks`)
if (bad) { console.error(`${bad} CAD check(s) failed`); process.exit(1) }
console.log('PASS')
