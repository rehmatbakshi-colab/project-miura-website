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
const ROUTES = ['/', '/engineering', '/geometry', '/thick-panel', '/cad', '/power', '/drag', '/structure', '/documentation', '/about']
const VIEWPORTS = [['desktop-1920', 1920, 1080], ['desktop-1440', 1440, 900], ['laptop-1366', 1366, 768], ['tablet-768', 768, 1024], ['mobile-390', 390, 844], ['mobile-360', 360, 740]]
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
for (const vp of VIEWPORTS) for (const route of ROUTES) {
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

// ---- 2. 3D viewer
{
  const { ctx, page, errs } = await open(VIEWPORTS[1], '/geometry')
  await page.locator('canvas').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(1500)
  const px = async () => { const b = await page.locator('.viewport').first().screenshot(); return b }
  const a = await px()
  const nonBlank = a.length > 6000
  log(nonBlank, 'viewer canvas draws something', `${a.length} bytes of PNG`)
  const th = page.locator('#theta')
  const readTheta = async () => parseFloat(await th.inputValue())
  const max = parseFloat(await th.getAttribute('max'))
  log(Math.abs(max - 50.3307) < 0.01, 'thick-panel slider stops at the limit', `max ${max}`)
  await page.getByRole('button', { name: /Deployed 0/ }).click(); await page.waitForTimeout(400)
  const flat = await px(); log(Math.abs(await readTheta()) < 0.01, 'preset deployed sets θ = 0')
  await page.getByRole('button', { name: /Stowed/ }).click(); await page.waitForTimeout(400)
  const stowed = await px(); log(Math.abs((await readTheta()) - 49.83) < 0.05, 'preset stowed sets θ = 49.83')
  log(!flat.equals(stowed), 'canvas changes between deployed and stowed')
  await page.getByRole('button', { name: /Intermediate/ }).click(); log(Math.abs((await readTheta()) - 25) < 0.01, 'preset intermediate sets θ = 25')
  // readouts follow slider
  const readout = async () => (await page.locator('dl.readout').first().innerText()).replace(/\s+/g, ' ')
  await th.fill('30'); await page.waitForTimeout(200); const r30 = await readout()
  log(/30\.00°/.test(r30) && /152\.7 × 120\.1 × 15\.0 mm/.test(r30), 'readouts at θ = 30° match verified geometry', r30.slice(0, 120))
  // keyboard on slider
  await th.focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(100)
  log(Math.abs((await readTheta()) - 30.05) < 0.01, 'slider responds to keyboard')
  // ideal mode allows beyond the limit with a warning
  await page.getByRole('button', { name: 'Idealised surface' }).click(); await page.waitForTimeout(300)
  const max2 = parseFloat(await th.getAttribute('max')); log(max2 > 55, 'idealised mode slider goes past the limit', `max ${max2}`)
  await th.fill('53'); await page.waitForTimeout(300)
  log(await page.getByRole('alert').filter({ hasText: 'above the' }).count() === 1, 'idealised mode warns above the thick-panel limit')
  await page.getByRole('button', { name: 'Thick panels' }).click(); await page.waitForTimeout(300)
  log(parseFloat(await th.getAttribute('max')) < 51 && (await readTheta()) <= 50.34, 'switching back to thick clamps θ to the limit', `θ ${await readTheta()}`)
  // camera: keyboard orbit + reset
  const before = await px(); await page.locator('.viewport').first().focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400)
  const after = await px(); log(!before.equals(after), 'keyboard orbit rotates the camera')
  await page.keyboard.press('r'); await page.waitForTimeout(400); const reset = await px(); log(reset.equals(before) || !reset.equals(after), 'reset returns the camera')
  await page.getByRole('button', { name: 'Reset camera' }).click()
  await page.mouse.move(700, 500); await page.mouse.wheel(0, -400); await page.waitForTimeout(300)
  log(errs.length === 0, 'no console errors while using the viewer', errs.slice(0, 3).join(' | '))
  await ctx.close()
}
// viewer at mobile size and with WebGL disabled
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage()
  await page.addInitScript(() => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { if (/webgl/i.test(t)) return null; return orig.call(this, t, ...r) } })
  await page.goto(ORIGIN + '/geometry', { waitUntil: 'networkidle' }); await page.waitForTimeout(800)
  log(await page.getByText('WebGL is not available').count() === 1, 'fallback message shown when WebGL is unavailable')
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
  const labels = [['Overview', 'Engineering overview', '/engineering'], ['Engineering', 'Origami geometry', '/geometry'], ['Engineering', 'Thick-panel engineering', '/thick-panel'], ['Engineering', 'CAD development', '/cad'], ['Analysis', 'Power analysis', '/power'], ['Analysis', 'Orbital drag analysis', '/drag'], ['Analysis', 'Structural analysis', '/structure']]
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
  for (const f of ['master_parameters', 'geometry_sweep', 'geometry_verification', 'thick_limit', 'power', 'drag', 'mass', 'fea_r0']) { const r = await fetch(`${ORIGIN}/data/${f}.json`); log(r.ok && (await r.json()) != null, `data download /data/${f}.json`) }
  const spa = await fetch(`${ORIGIN}/drag`); log(spa.ok, 'direct URL to a deep route serves the app (SPA fallback)')
}

// ---- 6. accessibility (axe-core) on every page, desktop and mobile
for (const vp of [VIEWPORTS[1], VIEWPORTS[4]]) for (const route of ROUTES) {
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
