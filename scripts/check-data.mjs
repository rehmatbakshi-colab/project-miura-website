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
console.log(`data: ${m.rows.length} parameter rows, limit ${t.limit_closed_form_deg.toFixed(3)} deg`)
if (bad) { console.error(`${bad} data check(s) failed`); process.exit(1) }
console.log('PASS')
