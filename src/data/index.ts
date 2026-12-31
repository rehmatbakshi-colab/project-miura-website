import sweepRaw from './geometry_sweep.json'
import verificationRaw from './geometry_verification.json'
import thickRaw from './thick_limit.json'
import massRaw from './mass.json'
import powerRaw from './power.json'
import dragRaw from './drag.json'
import feaRaw from './fea_r0.json'
import masterRaw from './master_parameters.json'

export type SweepRow = { theta: number; W: number; L: number; H: number; H_with_hw: number; u: number; v: number; t: number; s: number; tilt: number; rho_a: number; rho_b: number; thick_ok: boolean }
export type ParamRow = { id: string; name: string; value: string | number; unit: string; status: 'REQUIREMENT' | 'CALCULATED' | 'ASSUMPTION' | 'PLACEHOLDER' | 'UNVERIFIED'; source: string; note: string }

export const sweep = sweepRaw as SweepRow[]
export const verification = verificationRaw
export const thick = thickRaw
export const mass = massRaw
export const power = powerRaw
export const drag = dragRaw
export const fea = feaRaw
export const master = masterRaw as unknown as { baseline: string; generated: string; rows: ParamRow[] }

/** Files in public/data/, offered for download beside every chart. */
export const DATA_FILES = {
  sweep: 'data/geometry_sweep.json', verification: 'data/geometry_verification.json', thick: 'data/thick_limit.json', mass: 'data/mass.json',
  power: 'data/power.json', drag: 'data/drag.json', fea: 'data/fea_r0.json', master: 'data/master_parameters.json',
} as const

export const LIMIT_DEG = thick.limit_closed_form_deg
export const STOW_DEG = thick.theta_stow_deg
export const ALPHA_DEG = 56
export const ENVELOPE = { x: 100, y: 100, z: 30 }
