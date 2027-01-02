import sweepRaw from './geometry_sweep.json'
import verificationRaw from './geometry_verification.json'
import thickRaw from './thick_limit.json'
import massRaw from './mass.json'
import powerRaw from './power.json'
import dragRaw from './drag.json'
import feaRaw from './fea_r0.json'
import masterRaw from './master_parameters.json'
import designsRaw from './site_designs.json'
import perf2Raw from './site_perf.json'
import cadRaw from './site_cad.json'

export type SweepRow = { theta: number; W: number; L: number; H: number; H_with_hw: number; u: number; v: number; t: number; s: number; tilt: number; rho_a: number; rho_b: number; thick_ok: boolean }
export type ParamRow = { design?: string; id: string; name: string; value: string | number; unit: string; status: 'REQUIREMENT' | 'CALCULATED' | 'ASSUMPTION' | 'PLACEHOLDER' | 'UNVERIFIED'; source: string; note: string }

export const sweep = sweepRaw as SweepRow[]
export const verification = verificationRaw
export const thick = thickRaw
export const mass = massRaw
export const power = powerRaw
export const drag = dragRaw
export const fea = feaRaw
export const master = masterRaw as unknown as { baseline: string; selected?: string; note?: string; generated: string; rows: ParamRow[] }

// ---- 2.0 design study (data-pipeline/v2_*.py -> site_*.json) ----
export type Mass = { panels_Al: number; hinge_hardware: number; release_and_actuator_allowance: number; cells_and_adhesive: number; wiring: number; total: number; panels_FR4: number }
export type VsTheta = { theta: number; W: number; L: number; H: number; A_proj_normal: number; tilt: number }
export type DesignRec = {
  key: 'R1p' | 'R0' | 'RA' | 'R2' | 'RC' | 'RD' | 'RE'; label: string; candidate: string; role: string
  a: number; b: number; alpha: number; R: number; C: number; T: number; g: number; beta: number; ell: number
  A: number; A_top: number; A_active: number; frac: number; mass: number; W: number; L: number; H: number; crease: number; facets: number
  theta_lim: number; theta_stow: number; rho_panel_limit_deg: number; gamma_back_deg: number; gamma_land_deg: number; limit_governed_by: string
  flat: { W: number; L: number }; facet_tilt_stow_deg: number; xcomp: number; notch_cutback_mm: number; hardware_contact_rho_deg: number | null
  solid_bbox_stow: { W: number; L: number; H: number }; land_headroom_um_zero_margin: number | null; theta_fit_deg: number | null; fit_window_deg: number | null
  scan_3d_limit_deg?: number; scan_minus_closed_deg?: number; P_ideal_W: number; P_real_W: number; fits_envelope: boolean
  area_vs_baseline_pct: number; active_vs_baseline_pct: number; area_vs_R0_pct: number; vs_theta: VsTheta[]; mass_breakdown_g: Mass
  cad: { facets_cad: number; facets_expected: number; volume_cad_mm3: number; volume_python_mm3: number; volume_diff_pct: number; top_area_cad_mm2: number; top_area_python_mm2: number; panel_mass_Al_g: number } | null
}
type CadState = { theta: number; solid_bbox: { W: number; L: number; H: number }; kinematic_extent: { W: number; L: number; H: number }; fits_100x100x30_solid_bbox: boolean; interference_mm3: number | null; pairs_tested: number | null }
export const cadData = cadRaw as unknown as { release: Record<string, number>; designs: Record<string, { states: Record<string, CadState>; limit_check: Record<'limit_minus_0p05' | 'limit_plus_0p30', { theta: number; overlap_mm3: number }>; cad_vs_python: { volume_diff_pct: number; top_area_diff_pct: number; facets_cad: number } }> }
export const designData = designsRaw as unknown as { baseline: { A: number; A_active: number }; designs: DesignRec[] }

type Sweep = Record<string, { unshaded_mm2: number; lit_mm2: number; flat_mm2: number; effective_illuminated_active_mm2: number; power_real_W: number }>
export type PerfDesign = {
  A: number; frac: number; A_active: number; P_flat_normal_ideal_W: number; P_flat_normal_real_W: number
  fold_sweep: ({ theta: number } & Sweep)[]
  hemisphere: Record<string, { mean_lit_over_flat: number; frac_dirs_folded_better: number; mean_lit_mm2: number; mean_flat_mm2: number }>
  drag: { m_total_kg: number; A_tumble_stowed_m2: number; A_tumble_open_m2: number; life_yr_stowed: Record<string, number>; life_yr_open: Record<string, number>; open_vs_stowed_pct_F150: number; nose_on_open_m2: number; broadside_open_m2: number; edge_on_open_m2: number }
  structural_scaling: { array_mass_g: number; wing_centroid_from_root_mm: number; root_moment_Nm_per_g: number; root_force_N_per_g: number; panel_bending_stiffness_ratio_vs_R1p: number; note: string }
}
export const perf2 = perf2Raw as unknown as { method: string; eta: number; G0: number; wiring: number; placeholders_temp_eol: number; designs: Record<"R1'" | 'R0' | 'A' | 'B' | 'C', PerfDesign>; A_body_tumble_m2: number; drag_assumptions: Record<string, string | number>; bare_bus_life_yr: Record<string, number> }

// The optimisation dataset is 650 kB, so it is loaded on the pages that chart it and is not part of the main bundle.
type Cfg = { a: number; b: number; alpha: number; R: number; C: number; T: number; g: number; beta: number; A: number; A_active: number; mass: number; facets?: number; W?: number; L?: number; H?: number; theta_stow?: number }
export type OptData = {
  constraints: Record<string, number | number[] | Record<string, number>>; grid: Record<string, number[]>; counts: Record<string, number>; n_rows_fit_envelope: number; n_base_combinations: number; n_base_feasible_thick: number
  best: Record<string, { area: Cfg; active: Cfg }>
  pareto_baseline_section: Cfg[]; pareto_revised_section: Cfg[]
  by_param: Record<string, Record<string, { value: number; best_area: number; best_active: number; n: number }[]>>
  by_config_revised: (Cfg & { R: number; C: number })[]; by_config_baseline_section: (Cfg & { R: number; C: number })[]
  area_bins: { A_lo: number; A_hi: number; min_mass_g: number; min_volume_cm3: number; n: number }[]
  scatter: { A: number; Aact: number; mass: number; vol_cm3: number; facets: number }[]
  relax_land_gap: { g: number; ell: number; A: number; A_active: number; A_any: number; facets_any: number; cfg: Cfg }[]
  relax_height: { H: number; A: number; A_any: number; cfg: Cfg }[]
}
export const loadOptimisation = () => import('./site_optimisation.json').then((m) => m.default as unknown as OptData)

/** Files in public/data/, offered for download beside every chart. */
export const DATA_FILES = {
  sweep: 'data/geometry_sweep.json', verification: 'data/geometry_verification.json', thick: 'data/thick_limit.json', mass: 'data/mass.json',
  power: 'data/power.json', drag: 'data/drag.json', fea: 'data/fea_r0.json', master: 'data/master_parameters.json',
  designs: 'data/site_designs.json', optimisation: 'data/site_optimisation.json', perf2: 'data/site_perf.json', cad: 'data/site_cad.json',
} as const

export const LIMIT_DEG = thick.limit_closed_form_deg
export const STOW_DEG = thick.theta_stow_deg
export const ALPHA_DEG = 56
export const ENVELOPE = { x: 100, y: 100, z: 30 }
