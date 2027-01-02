// Writes the static pictures that the viewer shows when WebGL is not available: the CAD viewer of R1′ and R2, stowed and deployed.
// Usage (after `npm run build`):  CHROME_PATH=/path/to/chrome node scripts/make-viewer-fallbacks.mjs
// Each picture is a screenshot of the running viewer, converted to WebP by Pillow (python3 -c). Pictures are static; they do not follow the slider.
import { chromium } from 'playwright-core'
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, statSync } from 'node:fs'
const OUT = 'public/img/viewer', PORT = 4183, ORIGIN = `http://127.0.0.1:${PORT}`
mkdirSync(OUT, { recursive: true })
const srv = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
for (let i = 0; i < 50; i++) { try { if ((await fetch(ORIGIN)).ok) break } catch { /* wait */ } await new Promise((r) => setTimeout(r, 200)) }
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] })
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage()
await page.goto(ORIGIN + '/geometry', { waitUntil: 'networkidle' }); await page.locator('canvas').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(2500)
await page.addStyleTag({ content: 'header, .skip-link { display: none !important }' }) // the sticky site header would otherwise cover the top of the viewport in the screenshot
for (const [key, label] of [['R1p', 'R1′ baseline'], ['R2', 'R2 optimised']]) {
  await page.getByRole('button', { name: label, exact: true }).click(); await page.waitForTimeout(800)
  for (const [state, re] of [['stowed', /^Stowed/], ['deployed', /^Deployed/]]) {
    await page.getByRole('button', { name: re }).click(); await page.waitForTimeout(1200)
    const png = await page.locator('.viewport').first().screenshot(); const tmp = `/tmp/miura_fb_${key}_${state}.png`; writeFileSync(tmp, png)
    const dest = `${OUT}/${key}_${state}.webp`
    execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGB");im.thumbnail((1000,1000));im.save(sys.argv[2],"WEBP",quality=82,method=6);print(im.size)', tmp, dest], { stdio: 'inherit' })
    console.log('wrote', dest, Math.round(statSync(dest).size / 1024), 'kB')
  }
}
await b.close(); srv.kill()
