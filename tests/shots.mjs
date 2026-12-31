// Screenshots of selected pages: node tests/shots.mjs <outdir> <width>x<height> [fullpage] route...
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const [out, size, ...rest] = process.argv.slice(2); const full = rest[0] === 'full'; const routes = rest.filter((r) => r.startsWith('/'))
const [w, h] = size.split('x').map(Number); mkdirSync(out, { recursive: true })
const PORT = 4181, ORIGIN = `http://127.0.0.1:${PORT}`
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
for (let i = 0; i < 50; i++) { try { if ((await fetch(ORIGIN)).ok) break } catch { /* wait */ } await new Promise((r) => setTimeout(r, 200)) }
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] })
for (const r of routes) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage()
  await p.goto(ORIGIN + r, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200)
  const name = (r === '/' ? 'home' : r.slice(1).replace(/[/#]/g, '-')) + `-${w}x${h}${full ? '-full' : ''}.png`
  await p.screenshot({ path: `${out}/${name}`, fullPage: full }); console.log('wrote', `${out}/${name}`); await ctx.close()
}
await b.close(); srv.kill()
