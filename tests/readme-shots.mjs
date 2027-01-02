// Regenerates the README screenshots in docs/screenshots (needs a production build). node tests/readme-shots.mjs
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const OUT = 'docs/screenshots'; mkdirSync(OUT, { recursive: true })
const PORT = 4184, ORIGIN = `http://127.0.0.1:${PORT}`
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
for (let i = 0; i < 50; i++) { try { if ((await fetch(ORIGIN)).ok) break } catch { /* wait */ } await new Promise((r) => setTimeout(r, 200)) }
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] })
const open = async (route, w = 1440, h = 900) => { const c = await b.newContext({ viewport: { width: w, height: h } }); const p = await c.newPage(); await p.goto(ORIGIN + route, { waitUntil: 'networkidle' }); await p.addStyleTag({ content: 'header.sticky{position:static!important}' }); await p.waitForTimeout(1500); return { c, p } }
let s = await open('/'); await s.p.screenshot({ path: `${OUT}/home.png` }); await s.c.close()
s = await open('/geometry'); const v = s.p.locator('section.viewer'); await v.scrollIntoViewIfNeeded(); await s.p.waitForTimeout(800)
await v.screenshot({ path: `${OUT}/viewer-stowed.png` })
await s.p.getByRole('button', { name: /Intermediate/ }).click(); await s.p.waitForTimeout(600); await v.screenshot({ path: `${OUT}/viewer-intermediate.png` })
await s.p.getByRole('button', { name: /Deployed 0/ }).click(); await s.p.waitForTimeout(600); await v.screenshot({ path: `${OUT}/viewer-deployed.png` })
await s.p.getByRole('button', { name: 'Idealised surface' }).click(); await s.p.locator('#theta').fill('68'); await s.p.waitForTimeout(600); await v.screenshot({ path: `${OUT}/viewer-idealised-beyond-limit.png` })
await s.c.close()
s = await open('/compare'); await s.p.locator('canvas').first().waitFor({ timeout: 30000 }); await s.p.waitForTimeout(2500); const cv = s.p.locator('.viewport').first(); await cv.scrollIntoViewIfNeeded(); await cv.screenshot({ path: `${OUT}/viewer-compare.png` }); await s.c.close()
s = await open('/optimisation'); await s.p.waitForSelector('svg.recharts-surface', { timeout: 30000 }); await s.p.waitForTimeout(800); await s.p.locator('#fig-pareto').screenshot({ path: `${OUT}/chart-pareto.png` }); await s.p.locator('#fig-config').screenshot({ path: `${OUT}/optimisation-config-table.png` }); await s.c.close()
s = await open('/thick-panel'); await s.p.locator('svg[role=img]').first().scrollIntoViewIfNeeded(); await s.p.locator('svg[role=img]').first().locator('xpath=..').screenshot({ path: `${OUT}/thick-panel-section.png` }); await s.p.locator('#fig-landgap').screenshot({ path: `${OUT}/chart-land-gap.png` }); await s.c.close()
s = await open('/power'); await s.p.locator('#fig-hemisphere').screenshot({ path: `${OUT}/chart-power-hemisphere.png` }); await s.c.close()
s = await open('/drag'); await s.p.locator('#fig-life').screenshot({ path: `${OUT}/chart-drag-lifetime.png` }); await s.c.close()
s = await open('/', 390, 844); await s.p.screenshot({ path: `${OUT}/home-mobile.png` }); await s.c.close()
await b.close(); srv.kill(); console.log('screenshots written to', OUT)
