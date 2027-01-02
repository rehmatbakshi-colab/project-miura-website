// Registry of the designs the site can show. Every number comes from the design-study data (src/data/site_designs.json, site_perf.json); nothing is typed in here.
import { designData, perf2, type DesignRec, type PerfDesign } from '../data'
import type { Params } from './miuraCore'

export type DesignKey = DesignRec['key']
export const DESIGNS = designData.designs
export const design = (k: DesignKey): DesignRec => DESIGNS.find((d) => d.key === k)!
/** Designs that have a CAD model (the two rejected candidates D and E were assessed numerically only). */
export const VIEWABLE: DesignKey[] = ['R1p', 'R2', 'RA', 'RC', 'R0']
export const BASELINE = design('R1p')
export const SELECTED = design('R2')
export const ORIGINAL = design('R0')

export const paramsOf = (d: DesignRec): Params => ({ a: d.a, b: d.b, alphaDeg: d.alpha, R: d.R, C: d.C, T: d.T, g: d.g, betaDeg: d.beta, ell: d.ell })

const PERF_KEY = { R1p: "R1'", R0: 'R0', RA: 'A', R2: 'B', RC: 'C' } as const
export const perfOf = (k: DesignKey): PerfDesign | undefined => (PERF_KEY as Record<string, "R1'" | 'R0' | 'A' | 'B' | 'C'>)[k] ? perf2.designs[(PERF_KEY as Record<string, "R1'" | 'R0' | 'A' | 'B' | 'C'>)[k]] : undefined

/** Short names used on buttons and charts. */
export const SHORT: Record<DesignKey, string> = { R1p: 'R1′ baseline', R2: 'R2 optimised', RA: 'Candidate A', RC: 'Candidate C', R0: 'R0 original', RD: 'Candidate D', RE: 'Candidate E' }

/** The four CAD states, as fractions of the stow angle. They match the files in the CAD download. */
export const CAD_STATES = [
  { id: 'stowed', label: 'Stowed', f: 1 },
  { id: 'partial', label: 'Partial', f: 2 / 3 },
  { id: 'intermediate', label: 'Intermediate', f: 1 / 3 },
  { id: 'deployed', label: 'Deployed', f: 0 },
] as const

/** Effective illuminated solar-active area (sun normal to the wing base, self-shading included). Only computed at the angles of the fold sweep, so it returns null elsewhere. */
export function effectiveAt(k: DesignKey, theta: number): number | null {
  const pf = perfOf(k); if (!pf) return null
  const row = pf.fold_sweep.find((r) => Math.abs(r.theta - theta) < 0.06)
  return row ? row.normal.effective_illuminated_active_mm2 : null
}
export const pct = (x: number, base: number) => (100 * (x - base)) / base
export const signed = (x: number, d = 1) => `${x >= 0 ? '+' : '\u2212'}${Math.abs(x).toFixed(d)}`

/** Fixed-decimal text for a value that is null when it does not exist for a design (R0 has no fit window because it never fits). */
export const fix = (x: number | null | undefined, n = 1) => (x == null ? 'n/a' : x.toFixed(n))
