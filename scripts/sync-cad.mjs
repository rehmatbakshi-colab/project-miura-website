// Copies the approved CAD downloads (cad/release/) into public/cad/ so the site can offer them. Runs before every build (npm "prebuild").
// Only the files listed here are published. Everything else under cad/ stays in the repository only.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
const APPROVED = ['miura_cad_step_R1p_R2.zip', 'miura_cad_stl_R1p_R2.zip', 'miura_cad_glb_R1p_R2.zip', 'miura_drawings_R1p_R2.pdf']
mkdirSync('public/cad', { recursive: true })
for (const f of APPROVED) {
  if (!existsSync(`cad/release/${f}`)) { console.error(`missing cad/release/${f}`); process.exit(1) }
  copyFileSync(`cad/release/${f}`, `public/cad/${f}`); console.log('cad download', f)
}
