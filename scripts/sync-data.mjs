// Copies regenerated datasets from data-pipeline/out/ into the places the site reads them (src/data for imports, public/data for downloads).
// fea_r0.json is not regenerated: it is transcribed from the earlier R0 finite-element study and kept as is.
// v2_*.json are intermediate pipeline files (a 3 MB sweep among them) and are not published; the site reads the site_*.json exports instead.
import { copyFileSync, existsSync, readdirSync } from 'node:fs'
const dir = 'data-pipeline/out'
if (!existsSync(dir)) { console.error(`${dir} not found. Run data-pipeline/run_all.sh first.`); process.exit(1) }
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json') && !x.startsWith('v2_'))) { copyFileSync(`${dir}/${f}`, `src/data/${f}`); copyFileSync(`${dir}/${f}`, `public/data/${f}`); console.log('synced', f) }
