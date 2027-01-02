// Local load-time and payload figures for the production build (unthrottled localhost, so only relative sizes are meaningful).
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
const PORT = 4185, ORIGIN = `http://127.0.0.1:${PORT}`
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
for (let i = 0; i < 50; i++) { try { if ((await fetch(ORIGIN)).ok) break } catch { /* wait */ } await new Promise((r) => setTimeout(r, 200)) }
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] })
for (const route of ['/', '/geometry', '/cad', '/optimisation', '/compare', '/power', '/documentation']) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage()
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable'); let bytes = 0, n = 0
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; n++ })
  await p.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true }) })
  await p.goto(ORIGIN + route, { waitUntil: 'networkidle' }); await p.waitForTimeout(500)
  const m = await p.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0, lcp: window.__lcp, dcl: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart }))
  console.log(`${route.padEnd(15)} requests ${String(n).padStart(3)}  transferred ${(bytes / 1024).toFixed(0).padStart(5)} kB  FCP ${m.fcp.toFixed(0)} ms  LCP ${m.lcp.toFixed(0)} ms  DCL ${m.dcl} ms`)
  await ctx.close()
}
await b.close(); srv.kill()
