// End-to-end checks against the production build (npm run build first). Uses the system Chrome/Chromium via playwright-core.
//   CHROME_PATH=/usr/bin/google-chrome node tests/e2e.mjs [--shots dir]
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const axeSrc = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

const PORT = 4179, ORIGIN = `http://127.0.0.1:${PORT}`
const shotsIdx = process.argv.indexOf('--shots'); const SHOTS = shotsIdx > 0 ? process.argv[shotsIdx + 1] : null
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome'
const ROUTES = ['/', '/engineering', '/geometry', '/thick-panel', '/cad', '/optimisation', '/compare', '/power', '/drag', '/structure', '/documentation', '/about']
const VIEWPORTS = [['desktop-1920', 1920, 1080], ['desktop-1440', 1440, 900], ['laptop-1366', 1366, 768], ['tablet-768', 768, 1024], ['mobile-390', 390, 844], ['mobile-360', 360, 740]]
const QUICK = process.env.QUICK === '1' // QUICK=1 runs the matrix of pages and the axe pass at desktop size only (for iterating); the release run is without it
const results = []; let failures = 0
const log = (ok, name, detail = '') => { results.push({ ok, name, detail }); if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`) }

const server = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
for (let i = 0; i < 50; i++) { try { const r = await fetch(ORIGIN); if (r.ok) break } catch { /* not up yet */ } await wait(200) }

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] })
const KNOWN_NOISE = [/GPU stall due to ReadPixels/i, /Automatic fallback to software WebGL/i, /GroupMarkerNotSet/i]
const noisy = (t) => KNOWN_NOISE.some((r) => r.test(t))

async function open(vp, route) {
  const ctx = await browser.newContext({ viewport: { width: vp[1], height: vp[2] }, deviceScaleFactor: 1 })
  const page = await ctx.newPage(); const errs = []
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !noisy(m.text())) errs.push(`${m.type()}: ${m.text()}`) })
  page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`))
  page.on('requestfailed', (r) => errs.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`))
  page.on('response', (r) => { if (r.status() >= 400) errs.push(`http ${r.status()}: ${r.url()}`) })
  const t0 = Date.now(); await page.goto(ORIGIN + route, { waitUntil: 'networkidle' }); const ms = Date.now() - t0
  return { ctx, page, errs, ms }
}

// ---- 1. every page at every viewport: renders, title, h1, no console errors, no horizontal overflow
for (const vp of (QUICK ? [VIEWPORTS[1]] : VIEWPORTS)) for (const route of ROUTES) {
  const { ctx, page, errs, ms } = await open(vp, route)
  const info = await page.evaluate(() => ({ h1: document.querySelector('h1')?.textContent ?? '', title: document.title, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, main: !!document.querySelector('main#main'), h1count: document.querySelectorAll('h1').length }))
  log(info.h1.length > 0 && info.h1count === 1 && info.title.includes('MIURA') && info.main, `render ${vp[0]} ${route}`, `h1="${info.h1.slice(0, 30)}" load ${ms} ms`)
  log(info.overflow <= 1, `no horizontal overflow ${vp[0]} ${route}`, info.overflow > 1 ? `overflow ${info.overflow}px` : '')
  log(errs.length === 0, `no console errors ${vp[0]} ${route}`, errs.slice(0, 3).join(' | '))
  if (SHOTS && ['desktop-1920', 'desktop-1440', 'laptop-1366', 'mobile-390'].includes(vp[0]) && (route === '/' || vp[0] === 'desktop-1440')) {
    await page.waitForTimeout(600); await page.screenshot({ path: `${SHOTS}/${vp[0]}${route === '/' ? '-home' : route.replace('/', '-')}.png`, fullPage: false })
  }
  await ctx.close()
}

// ---- 2. 3D viewer (design selector, CAD fold states, thick vs idealised, part toggles, camera)
{
  const { ctx, page, errs } = await open(VIEWPORTS[1], '/geometry')
  await page.locator('canvas').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(2500)
  const px = async () => page.locator('.viewport').first().screenshot()
  const a = await px()
  log(a.length > 6000, 'viewer canvas draws something', `${a.length} bytes of PNG`)
  const th = page.locator('#theta'); const readTheta = async () => parseFloat(await th.inputValue())
  const readout = async () => (await page.locator('dl.readout').first().innerText()).replace(/\s+/g, ' ')
  const btn = (n, exact = false) => page.getByRole('button', { name: n, exact })
  const settle = () => page.waitForTimeout(500)
  // default design is the selected one, R2
  log(/R2 optimised/.test(await readout()) && Math.abs((await readTheta()) - 64.69) < 0.03, 'viewer opens on R2 at its stow angle', (await readout()).slice(0, 90))
  log(Math.abs(parseFloat(await th.getAttribute('max')) - 65.19) < 0.01, 'R2 thick-panel slider stops at its limit 65.19°', `max ${await th.getAttribute('max')}`)
  // the four CAD states
  await btn(/^Deployed/).click(); await settle(); const flat = await px(); log(Math.abs(await readTheta()) < 0.01, 'preset deployed sets θ = 0')
  await btn(/^Intermediate/).click(); await settle(); log(Math.abs((await readTheta()) - 21.56) < 0.02, 'preset intermediate sets θ = 21.56 (1/3 of stow)', `θ ${await readTheta()}`)
  await btn(/^Partial/).click(); await settle(); log(Math.abs((await readTheta()) - 43.13) < 0.02, 'preset partial sets θ = 43.13 (2/3 of stow)', `θ ${await readTheta()}`)
  await btn(/^Stowed/).click(); await settle(); const stowed = await px(); log(Math.abs((await readTheta()) - 64.69) < 0.02, 'preset stowed sets θ = 64.69')
  log(!flat.equals(stowed), 'canvas changes between deployed and stowed')
  log(/97\.2 × 96\.7 × 25\.9 mm/.test(await readout()), 'stowed R2 pack matches the CAD (97.2 × 96.7 × 25.9 mm)', (await readout()).slice(0, 160))
  // readouts follow the slider (values from the verified kinematics)
  await th.fill('30'); await page.waitForTimeout(250); const r30 = await readout()
  log(/30\.00°/.test(r30) && /148\.8 × 173\.8 × 14\.7 mm/.test(r30), 'R2 readouts at θ = 30° match verified geometry', r30.slice(0, 140))
  await th.focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(100)
  log(Math.abs((await readTheta()) - 30.05) < 0.01, 'slider responds to keyboard')
  // idealised mode goes past the thick-panel limit and says so
  await btn('Idealised surface').click(); await settle()
  const max2 = parseFloat(await th.getAttribute('max')); log(max2 > 66, 'idealised mode slider goes past the thick limit', `max ${max2}`)
  await th.fill('68'); await page.waitForTimeout(300)
  log(await page.getByRole('alert').filter({ hasText: 'above the' }).count() === 1, 'idealised mode warns above the thick-panel limit')
  await btn(/^Thick panels/).click(); await settle()
  log(parseFloat(await th.getAttribute('max')) < 66 && (await readTheta()) <= 65.19, 'switching back to thick panels clamps θ to the limit', `θ ${await readTheta()}`)
  // design selector: R1′ has its own limit, R0 warns that it does not fit
  await btn('R1′ baseline', true).click(); await settle()
  log(Math.abs(parseFloat(await th.getAttribute('max')) - 50.33) < 0.01 && /R1′ baseline/.test(await readout()) && /32 \(4 rows × 8 columns\)/.test(await readout()), 'selecting R1′ loads its limit 50.33° and 32 facets', (await readout()).slice(0, 120))
  await btn('Candidate C', true).click(); await settle(); log(/36 \(6 rows × 6 columns\)/.test(await readout()), 'selecting candidate C loads 36 facets')
  await btn('R0 original', true).click(); await settle()
  log(await page.getByRole('alert').filter({ hasText: 'does not fit' }).count() === 1, 'R0 shows the does-not-fit warning')
  await btn('R2 optimised', true).click(); await settle()
  log(await page.getByRole('alert').filter({ hasText: 'does not fit' }).count() === 0, 'warning disappears for R2')
  // part toggles change the drawing and their pressed state
  await btn(/^Deployed/).click(); await settle()
  for (const [name, start] of [['Envelope 100 × 100 × 30 mm', 'true'], ['Dimensions', 'true'], ['Hinge axes', 'false'], ['Mounting plate (reference)', 'false'], ['CubeSat body (reference)', 'false']]) {
    const t = btn(name, true); const before = await px()
    const was = await t.getAttribute('aria-pressed'); await t.click(); await settle()
    const now = await t.getAttribute('aria-pressed'); const after = await px()
    log(was === start && now !== was && !before.equals(after), `toggle "${name}" flips and redraws`, `was ${was} now ${now}`)
    await t.click(); await settle()
  }
  // camera: keyboard orbit + reset
  const before = await px(); await page.locator('.viewport').first().focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400)
  const after = await px(); log(!before.equals(after), 'keyboard orbit rotates the camera')
  await page.keyboard.press('r'); await page.waitForTimeout(500); const reset = await px(); log(!reset.equals(after), 'reset key changes the view back')
  await btn('Reset camera').click()
  await page.mouse.move(700, 500); await page.mouse.wheel(0, -400); await page.waitForTimeout(300)
  await btn('Sweep fold').click(); await page.waitForTimeout(900); const w1 = await readTheta(); await page.waitForTimeout(500); const w2 = await readTheta(); log(Math.abs(w1 - w2) > 0.5, 'fold sweep animates the slider', `${w1.toFixed(1)} → ${w2.toFixed(1)}`)
  log(errs.length === 0, 'no console errors while using the viewer', errs.slice(0, 3).join(' | '))
  await ctx.close()
}
// the CAD model files the viewer loads are served, and the viewer uses them (no fallback badge)
{
  const { ctx, page } = await open(VIEWPORTS[1], '/cad')
  await page.locator('canvas').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(2500)
  log(await page.getByText('CAD facet solids').count() >= 1, 'CAD page viewer is drawing the CAD facet solids (not the fallback)')
  for (const f of ['R1p', 'R2', 'RA', 'RC', 'R0']) for (const e of [`${f}.json`, `${f}_facet_t0.glb`, `${f}_facet_t1.glb`]) { const r = await fetch(`${ORIGIN}/models/${e}`); log(r.ok && (await r.arrayBuffer()).byteLength > 200, `model file /models/${e}`) }
  await ctx.close()
}
// compare view: both designs in one scene with shared fold controls
{
  const { ctx, page, errs } = await open(VIEWPORTS[1], '/compare')
  await page.locator('canvas').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(2500)
  const px = async () => page.locator('.viewport').first().screenshot()
  const rd = async () => (await page.locator('dl.readout').first().innerText()).replace(/\s+/g, ' ')
  const s1 = await px(); log(s1.length > 6000, 'compare viewer draws something', `${s1.length} bytes`)
  log(/R1′ fold angle 49\.83° of 49\.83°/.test(await rd()) && /R2 fold angle 64\.69° of 64\.69°/.test(await rd()), 'compare opens with both designs stowed', (await rd()).slice(0, 140))
  await page.getByRole('button', { name: /^Deployed/ }).click(); await page.waitForTimeout(500)
  const s2 = await px(); log(/R1′ fold angle 0\.00°/.test(await rd()) && /R2 fold angle 0\.00°/.test(await rd()) && !s1.equals(s2), 'deployed preset unfolds both designs together')
  await page.locator('#fold-frac').fill('0.5'); await page.waitForTimeout(400)
  log(/R1′ fold angle 24\.92°/.test(await rd()) && /R2 fold angle 32\.34°/.test(await rd()), 'slider at 50 % gives half of each stow angle', (await rd()).slice(0, 140))
  await page.getByRole('button', { name: 'Hinge axes', exact: true }).click(); await page.waitForTimeout(400)
  log(await page.getByRole('button', { name: 'Hinge axes', exact: true }).getAttribute('aria-pressed') === 'true', 'hinge axes toggle works in compare view')
  await page.getByRole('button', { name: 'Reset camera' }).click(); await page.waitForTimeout(300)
  const hs = await page.locator('h2').allInnerTexts(); log(hs.some((h) => /does not demonstrate/i.test(h)), 'compare page has "What this study does not demonstrate"')
  const tab = await page.locator('main table').first().innerText(); log(/Physical area/i.test(tab) && /Solar-active/i.test(tab) && /Effective/i.test(tab) && /Projected/i.test(tab), 'comparison table keeps four area definitions apart')
  log(errs.length === 0, 'no console errors on compare page', errs.slice(0, 3).join(' | '))
  await ctx.close()
}
// optimisation page: headings, heat table toggle, charts
{
  const { ctx, page, errs } = await open(VIEWPORTS[1], '/optimisation')
  await page.waitForSelector('svg.recharts-surface', { timeout: 20000 }); await page.waitForTimeout(800)
  const h1 = await page.locator('h1').innerText(); log(/Design optimisation and area improvement/i.test(h1), 'optimisation page title', h1)
  log((await page.locator('svg.recharts-surface').count()) >= 2, 'optimisation charts draw', `${await page.locator('svg.recharts-surface').count()} charts`)
  const txt = await page.locator('main').innerText(); log(/Physical area/.test(txt) && /Solar-active area/.test(txt) && /Projected area/.test(txt) && /Effective illuminated/.test(txt), 'page defines the four area measures')
  log(/R2/.test(txt) && /64\.69/.test(txt), 'page states the selected design R2 and its stow angle')
  log(errs.length === 0, 'no console errors on optimisation page', errs.slice(0, 3).join(' | '))
  await ctx.close()
}
// viewer at mobile size and with WebGL disabled
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage()
  await page.addInitScript(() => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { if (/webgl/i.test(t)) return null; return orig.call(this, t, ...r) } })
  await page.goto(ORIGIN + '/geometry', { waitUntil: 'networkidle' }); await page.waitForTimeout(800)
  log(await page.getByText('WebGL is not available').count() >= 1, 'fallback message shown when WebGL is unavailable')
  log(await page.getByRole('img', { name: /Side profile of the R2 optimised array/ }).count() === 1, 'fallback draws a side profile of the array')
  const img = page.getByRole('img', { name: /Fixed render of the R2 optimised CAD model/ }); await img.waitFor({ timeout: 5000 })
  log(await img.evaluate((e) => e.complete && e.naturalWidth === 1000), 'fallback shows the fixed CAD render (image loads)')
  log(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'fallback fits the 390 px screen without horizontal scroll')
  await page.goto(ORIGIN + '/compare', { waitUntil: 'networkidle' }); await page.waitForTimeout(800)
  log(await page.getByText('WebGL is not available').count() >= 1, 'compare page shows the no-WebGL message and keeps its table')
  await ctx.close()
}

// ---- 3. navigation, dropdowns, keyboard
{
  const { ctx, page } = await open(VIEWPORTS[1], '/')
  for (const group of ['Overview', 'Engineering', 'Analysis']) {
    const btn = page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: new RegExp('^' + group) })
    await btn.click(); log((await btn.getAttribute('aria-expanded')) === 'true', `dropdown opens: ${group}`)
    await page.keyboard.press('Escape'); log((await btn.getAttribute('aria-expanded')) === 'false', `Escape closes: ${group}`)
  }
  const labels = [['Overview', 'Engineering overview', '/engineering'], ['Engineering', 'Origami geometry', '/geometry'], ['Engineering', 'Thick-panel engineering', '/thick-panel'], ['Engineering', 'CAD development', '/cad'], ['Engineering', 'Design optimisation', '/optimisation'], ['Engineering', 'Baseline vs optimised', '/compare'], ['Analysis', 'Power analysis', '/power'], ['Analysis', 'Orbital drag analysis', '/drag'], ['Analysis', 'Structural analysis', '/structure']]
  for (const [g, l, path] of labels) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: new RegExp('^' + g) }).click()
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: l }).click(); await page.waitForURL('**' + path)
    log(new URL(page.url()).pathname === path, `nav: ${g} > ${l}`)
  }
  for (const [l, path] of [['Documentation', '/documentation'], ['About', '/about']]) { await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: l }).click(); await page.waitForURL('**' + path); log(true, `nav: ${l}`) }
  await page.getByRole('link', { name: 'PROJECT MIURA, home' }).click(); await page.waitForURL(ORIGIN + '/'); log(true, 'wordmark returns home')
  // keyboard: skip link then tab order reaches nav
  await page.goto(ORIGIN + '/', { waitUntil: 'networkidle' })
  await page.keyboard.press('Tab'); log((await page.evaluate(() => document.activeElement?.className)) === 'skip', 'first Tab stop is the skip link')
  await page.keyboard.press('Enter'); log(await page.evaluate(() => document.activeElement?.id) === 'main', 'skip link moves focus to main')
  // unknown route
  await page.goto(ORIGIN + '/no-such-page', { waitUntil: 'networkidle' }); log(await page.getByRole('heading', { name: 'Page not found' }).count() === 1, '404 route renders the not-found page')
  await ctx.close()
}
// mobile menu
{
  const { ctx, page } = await open(VIEWPORTS[4], '/')
  const menuBtn = page.getByRole('button', { name: 'Menu' }); await menuBtn.click()
  log(await page.getByRole('navigation', { name: 'Main' }).isVisible(), 'mobile menu opens')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: /^Analysis/ }).click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Power analysis' }).click(); await page.waitForURL('**/power')
  log(!(await page.getByRole('navigation', { name: 'Main' }).isVisible()), 'mobile menu closes after navigating')
  await ctx.close()
}

// ---- 4. internal links and anchors resolve
{
  const { ctx, page } = await open(VIEWPORTS[1], '/'); const seen = new Set(); let bad = []
  for (const route of ROUTES) {
    await page.goto(ORIGIN + route, { waitUntil: 'networkidle' })
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')))
    for (const h of hrefs) if (/^https?:/.test(h ?? '')) seen.add('ext:' + h)
    for (const h of hrefs) {
      if (!h || /^(mailto:|https?:|\/\/)/.test(h)) continue
      const key = route + '→' + h; if (seen.has(key)) continue; seen.add(key)
      if (h.startsWith('#')) { if (!(await page.$(`[id="${h.slice(1)}"]`))) bad.push(key); continue }
      const url = new URL(h, ORIGIN + route); const p = url.pathname
      if (/\.(json|pdf|png|svg|zip)$/.test(p)) { const r = await fetch(url); if (!r.ok) bad.push(`${key} http ${r.status}`); continue }
      const pg = await ctx.newPage(); await pg.goto(ORIGIN + p, { waitUntil: 'networkidle' })
      if (await pg.getByRole('heading', { name: 'Page not found' }).count()) bad.push(`${key} -> not found`)
      else if (url.hash && !(await pg.$(`[id="${decodeURIComponent(url.hash.slice(1))}"]`))) bad.push(`${key} anchor missing`)
      await pg.close()
    }
  }
  log(bad.length === 0, `all internal links and anchors resolve (${[...seen].filter((s) => s.includes('→')).length} checked)`, bad.slice(0, 5).join(' | '))
  const ext = [...seen].filter((s) => s.startsWith('ext:')).map((s) => s.slice(4)); console.log('external links (not fetched):', [...new Set(ext)].join(', '))
  await ctx.close()
}

// ---- 5. charts, equations, data downloads
{
  const { ctx, page, errs } = await open(VIEWPORTS[1], '/power')
  await page.waitForSelector('svg.recharts-surface')
  const n = await page.locator('svg.recharts-surface').count(); log(n >= 3, 'power page draws its charts', `${n} svg charts`)
  const labels = await page.locator('svg.recharts-surface').first().textContent(); log(/Fold angle/.test(labels) && /Ideal power/.test(labels), 'chart axes carry titles with units')
  await page.getByRole('button', { name: 'show data table' }).first().click(); log(await page.locator('table').filter({ hasText: 'Plotted values' }).count() >= 1, 'chart data table opens')
  await page.locator('svg.recharts-surface').first().hover({ position: { x: 300, y: 150 } }); await page.waitForTimeout(300)
  log(await page.locator('.recharts-tooltip-wrapper').first().isVisible(), 'chart tooltip appears on hover')
  log(errs.length === 0, 'no console errors on charts', errs.join(' | '))
  await ctx.close()
  const ctx2 = await browser.newContext(); const p2 = await ctx2.newPage(); await p2.goto(ORIGIN + '/thick-panel', { waitUntil: 'networkidle' })
  log((await p2.locator('.katex').count()) >= 3, 'equations render with KaTeX', `${await p2.locator('.katex').count()} formulas`)
  const bodyText = await p2.locator('main').innerText(); log(!/\\arcsin|\\frac|\\theta/.test(bodyText.replace(/\u200b/g, '')) || (await p2.locator('.katex-error').count()) === 0, 'no unrendered TeX or KaTeX errors')
  await ctx2.close()
  for (const f of ['site_designs', 'site_perf', 'site_optimisation', 'site_cad']) { const r = await fetch(`${ORIGIN}/data/${f}.json`); log(r.ok && (await r.json()) != null, `data download /data/${f}.json`) }
  // approved CAD downloads are served as real files; nothing else from cad/ is
  for (const [f, type, min] of [['miura_cad_step_R1p_R2.zip', /zip/, 1e6], ['miura_cad_stl_R1p_R2.zip', /zip/, 1e6], ['miura_cad_glb_R1p_R2.zip', /zip/, 5e5], ['miura_drawings_R1p_R2.pdf', /pdf/, 2e4]]) {
    const r = await fetch(`${ORIGIN}/cad/${f}`); const buf = new Uint8Array(await r.arrayBuffer())
    const magic = f.endsWith('.zip') ? (buf[0] === 0x50 && buf[1] === 0x4b) : (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46)
    log(r.ok && magic && buf.length > min, `CAD download /cad/${f}`, `${r.status} ${buf.length} bytes`)
    void type
  }
  for (const f of ['cad/miura_cad.py', 'cad/build_all.py', 'cad/verification/R2.json']) { const r = await fetch(`${ORIGIN}/${f}`); const ct = r.headers.get('content-type') ?? ''; log(!r.ok || /text\/html/.test(ct), `source path /${f} is not published as a file`, `${r.status} ${ct}`) }
  for (const f of ['master_parameters', 'geometry_sweep', 'geometry_verification', 'thick_limit', 'power', 'drag', 'mass', 'fea_r0']) { const r = await fetch(`${ORIGIN}/data/${f}.json`); log(r.ok && (await r.json()) != null, `data download /data/${f}.json`) }
  const spa = await fetch(`${ORIGIN}/drag`); log(spa.ok, 'direct URL to a deep route serves the app (SPA fallback)')
}

// ---- 6. accessibility (axe-core) on every page, desktop and mobile
for (const vp of (QUICK ? [VIEWPORTS[1]] : [VIEWPORTS[1], VIEWPORTS[4]])) for (const route of ROUTES) {
  const { ctx, page } = await open(vp, route); await page.waitForTimeout(500)
  await page.evaluate(axeSrc)
  const res = await page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'], resultTypes: ['violations'] }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes[0].html.slice(0, 120) })) })
  const serious = res.filter((v) => ['serious', 'critical'].includes(v.impact)); const minor = res.filter((v) => !['serious', 'critical'].includes(v.impact))
  log(serious.length === 0, `axe serious/critical ${vp[0]} ${route}`, serious.map((v) => `${v.id}(${v.n}) ${v.ex}`).slice(0, 3).join(' | '))
  if (minor.length) console.log(`  note ${vp[0]} ${route}: ${minor.map((v) => `${v.id}[${v.impact}](${v.n})`).join(', ')}`)
  await ctx.close()
}

await browser.close(); server.kill()
writeFileSync('tests/last-run.json', JSON.stringify({ when: new Date().toISOString(), failures, checks: results.length, results }, null, 1))
console.log(`\n${results.length - failures}/${results.length} checks passed${failures ? `, ${failures} FAILED` : ''}`)
process.exit(failures ? 1 : 0)
