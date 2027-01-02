// Verifies that src/data and public/data are identical, and that headline numbers quoted on the site match the data files.
import { readFileSync, readdirSync } from 'node:fs'
let bad = 0
const fail = (m) => { console.error('FAIL', m); bad++ }
for (const f of readdirSync('public/data')) {
  let a; try { a = readFileSync(`src/data/${f}`, 'utf8') } catch { if (f !== 'fea_r0.json') fail(`src/data/${f} missing`); continue }
  if (JSON.stringify(JSON.parse(a)) !== JSON.stringify(JSON.parse(readFileSync(`public/data/${f}`, 'utf8')))) fail(`${f} has different content in src/data and public/data`)
}
const j = (f) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8'))
const t = j('thick_limit.json'), m = j('master_parameters.json')
const near = (a, b, tol, what) => { if (Math.abs(a - b) > tol) fail(`${what}: ${a} vs ${b}`) }
near(t.limit_closed_form_deg, 50.3307, 1e-3, 'thick-panel limit')
near(t.theta_stow_deg, 49.8307, 1e-3, 'stow angle')
near(t.limit_3D_scan_deg, 50.341, 1e-3, '3-D scan limit')
if (!m.rows.every((r) => r.id && r.status && r.source !== undefined)) fail('parameter row missing id/status/source')
const allowed = new Set(['REQUIREMENT', 'CALCULATED', 'ASSUMPTION', 'PLACEHOLDER', 'UNVERIFIED'])
for (const r of m.rows) if (!allowed.has(r.status)) fail(`bad status ${r.status} in ${r.id}`)
const ids = new Set(); for (const r of m.rows) { if (ids.has(r.id)) fail(`duplicate id ${r.id}`); ids.add(r.id) }
// ---- 2.0: the baseline in the design table must still be the R1' of version 1.0.0 (baseline figures must not be changed to flatter the new design)
const dz = j('site_designs.json'), byKey = Object.fromEntries(dz.designs.map((x) => [x.key, x]))
for (const k of ['R1p', 'R2', 'R0']) if (!byKey[k]) fail(`site_designs.json has no ${k}`)
const b = byKey.R1p
near(b.A, 19896.9, 0.1, "R1' physical area"); near(b.theta_lim, t.limit_closed_form_deg, 1e-6, "R1' limit equals thick_limit.json"); near(b.theta_stow, t.theta_stow_deg, 1e-6, "R1' stow equals thick_limit.json")
near(b.a, 25, 0, "R1' a"); near(b.b, 30, 0, "R1' b"); near(b.alpha, 56, 0, "R1' alpha"); if (b.R !== 4 || b.C !== 8 || b.facets !== 32) fail("R1' layout changed")
const r2 = byKey.R2
if (r2.R * r2.C !== r2.facets) fail('R2 facets != rows x columns')
near(r2.area_vs_baseline_pct, (r2.A / b.A - 1) * 100, 0.01, 'R2 area vs baseline %'); near(r2.active_vs_baseline_pct, (r2.A_active / b.A_active - 1) * 100, 0.01, 'R2 active vs baseline %')
if (!(r2.theta_stow < r2.theta_lim)) fail('R2 stow angle must be below its limit')
for (const x of dz.designs) if (x.fits_envelope && !(x.mass <= 300)) fail(`${x.key} fits the envelope but mass ${x.mass} g > 300 g`)
// every design row in the master table must name a design that exists (by candidate label, or 'all')
const known = new Set(['all', ...dz.designs.map((x) => x.candidate), 'R2'])
for (const r of m.rows) if (r.design && !known.has(r.design)) fail(`row ${r.id} names unknown design ${r.design}`)
// CAD release files listed in the data must be the approved set
const cad = j('site_cad.json'); const approved = new Set(['miura_cad_step_R1p_R2.zip', 'miura_cad_stl_R1p_R2.zip', 'miura_cad_glb_R1p_R2.zip', 'miura_drawings_R1p_R2.pdf'])
for (const f of Object.keys(cad.release ?? {})) if (!approved.has(f)) fail(`unapproved release file listed: ${f}`)
console.log(`data: ${m.rows.length} parameter rows, limit ${t.limit_closed_form_deg.toFixed(3)} deg`)
if (bad) { console.error(`${bad} data check(s) failed`); process.exit(1) }
console.log('PASS')
