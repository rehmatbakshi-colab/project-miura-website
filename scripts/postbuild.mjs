// Single-page-app fallback: hosts that serve static files (GitHub Pages) show 404.html for unknown paths, so it must be the app shell.
import { copyFileSync, existsSync } from 'node:fs'
const idx = 'dist/index.html'
if (!existsSync(idx)) { console.error('dist/index.html missing'); process.exit(1) }
copyFileSync(idx, 'dist/404.html')
console.log('postbuild: wrote dist/404.html')
