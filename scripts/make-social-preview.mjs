// Renders the 1280 x 640 repository social-preview / Open Graph image from the real R1' crease pattern.
//   node --experimental-strip-types --no-warnings scripts/make-social-preview.mjs
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { writeFileSync } from 'node:fs'
import { R1P, vertices } from '../src/lib/miuraCore.ts'

const P = vertices(0), { C, R } = R1P
const sc = 3.1, ox = 745, oy = 112, H = 134
const X = (x) => ox + x * sc, Y = (y) => oy + (H - y) * sc
let quads = '', zig = '', straight = ''
for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) quads += `<polygon points="${[P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]].map((p) => `${X(p[0])},${Y(p[1])}`).join(' ')}" fill="#182538"/>`
for (let i = 0; i <= C; i++) for (let j = 0; j < R; j++) straight += `M${X(P[i][j][0])} ${Y(P[i][j][1])}L${X(P[i][j + 1][0])} ${Y(P[i][j + 1][1])}`
for (let i = 0; i < C; i++) for (let j = 0; j <= R; j++) zig += `M${X(P[i][j][0])} ${Y(P[i][j][1])}L${X(P[i + 1][j][0])} ${Y(P[i + 1][j][1])}`
const fonts = (w, f) => pathToFileURL(resolve(`node_modules/@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`)).href
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:SG;font-weight:700;src:url(${fonts(700, 'space-grotesk')})}
@font-face{font-family:SG;font-weight:500;src:url(${fonts(500, 'space-grotesk')})}
@font-face{font-family:PS;font-weight:400;src:url(${fonts(400, 'ibm-plex-sans')})}
@font-face{font-family:PM;font-weight:400;src:url(${fonts(400, 'ibm-plex-mono')})}
html,body{margin:0;width:1280px;height:640px;background:#080D16;color:#E9F0F7;overflow:hidden}
.t{position:absolute;left:72px;top:150px;width:560px}
h1{font:700 64px/1.05 SG;letter-spacing:.05em;margin:0}
p{font:500 26px/1.35 SG;margin:22px 0 0;color:#E9F0F7}
.n{font:400 20px/1.4 PM;color:#93A4B8;position:absolute;left:72px;bottom:56px;width:560px}
.bar{position:absolute;left:0;top:0;width:12px;height:640px;background:#36C5E8}
</style><div class="bar"></div>
<div class="t"><h1>PROJECT MIURA</h1><p>Investigating Multi-Functional Origami-Based Deployable Structures for CubeSat Applications</p></div>
<div class="n">Concept study. Calculation only. Baseline R1′: 4 × 8 Miura-ori, 25 × 30 mm facets.</div>
<svg width="1280" height="640" style="position:absolute;left:0;top:0">${quads}<path d="${zig}" stroke="#36C5E8" stroke-width="2.2" fill="none"/><path d="${straight}" stroke="#F0B45A" stroke-width="2.2" fill="none"/></svg>`
writeFileSync('/tmp/social.html', html)
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] })
const p = await b.newPage({ viewport: { width: 1280, height: 640 } })
await p.goto('file:///tmp/social.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
await p.screenshot({ path: 'public/social-preview.png' }); await b.close(); console.log('wrote public/social-preview.png')
