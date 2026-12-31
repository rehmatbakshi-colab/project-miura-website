// Numbers quoted in page text, derived from the data files and the geometry core so the prose cannot drift from the charts.
import { R1P, extents, totalArea, thickLimit } from './miuraCore'
import { drag, mass, power, STOW_DEG, LIMIT_DEG } from '../data'

const e = extents(STOW_DEG)
function bisect(f: (x: number) => boolean, lo: number, hi: number) { for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m)) lo = m; else hi = m } return (lo + hi) / 2 }
// Smallest fold angle at which the pack is still 100 mm wide, and the land at which the thick-panel limit falls to that angle.
const thetaFit = bisect((th) => extents(th).W > 100, 40, LIMIT_DEG)
const ellMax = bisect((l) => thickLimit({ ...R1P, ell: l }).limitDeg > thetaFit, R1P.ell, 0.3)
export const F = {
  fit: { thetaFit, window: LIMIT_DEG - thetaFit, ellMax, ellRise: ellMax - R1P.ell, wAt2Less: extents(STOW_DEG - 2).W },
  limit: LIMIT_DEG, stow: STOW_DEG, limitInfo: thickLimit(),
  pack: { W: e.W, L: e.L, H: e.H, Hhw: e.H + R1P.T },
  margin: { x: 100 - e.W, y: 100 - e.L, z: 30 - (e.H + R1P.T) },
  area: totalArea(R1P), areaPct: (totalArea(R1P) / 60000) * 100,
  massAl: mass.total_Al_g, massFr4: mass.total_FR4_g, massBudget: mass.budget_g,
  pIdeal: power.P_flat_normal_ideal_W,
  pReal: power.P_flat_normal_ideal_W * power.packing * power.wiring,
  pReal2: power.P_flat_normal_ideal_W * power.packing * power.wiring * power.placeholders_temp_eol,
  pStowNormal: (power.fold_sweep[power.fold_sweep.length - 1].normal as { shaded: number }).shaded,
  life: (cfg: keyof typeof drag.life, f = '150') => (drag.life[cfg].const as Record<string, number>)[f],
  openVsStowed: drag.open_vs_stowed_pct as Record<string, number>,
}
export const f1 = (x: number) => x.toFixed(1)
export const f2 = (x: number) => x.toFixed(2)
export const f3 = (x: number) => x.toFixed(3)
export const fmtInt = (x: number) => Math.round(x).toLocaleString('en-US')
