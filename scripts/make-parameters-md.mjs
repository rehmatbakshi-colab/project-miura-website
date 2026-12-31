// Renders docs/PARAMETERS.md from public/data/master_parameters.json so the document cannot drift from the data.
import { readFileSync, writeFileSync } from 'node:fs'
const m = JSON.parse(readFileSync('public/data/master_parameters.json', 'utf8'))
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|')
const v = (r) => `${typeof r.value === 'number' ? +r.value.toPrecision(6) : r.value}${r.unit ? ' ' + r.unit : ''}`
let out = `# Master parameter table (baseline ${m.baseline})\n\nGenerated from \`public/data/master_parameters.json\` (${m.rows.length} rows, ${m.generated}). Do not edit by hand: change the data pipeline and run \`npm run docs:parameters\`.\n\nStatus: **requirement** set by the brief; **calculated** computed from other rows; **assumption** chosen; **placeholder** stand-in that needs a source; **unverified** from a source not yet checked.\n\n| ID | Parameter | Value | Status | Source | Note |\n|---|---|---|---|---|---|\n`
for (const r of m.rows) out += `| ${esc(r.id)} | ${esc(r.name)} | ${esc(v(r))} | ${r.status.toLowerCase()} | ${esc(r.source)} | ${esc(r.note)} |\n`
writeFileSync('docs/PARAMETERS.md', out); console.log('wrote docs/PARAMETERS.md', m.rows.length, 'rows')
