"""Appends the R2 (optimised design) rows to the master parameter table, so one table stays the single source of truth for every value on the site.
Reads  out/site_designs.json, out/site_perf.json and the committed public/data/master_parameters.json (R1' rows).
Writes out/master_parameters.json.  Idempotent: rows whose id starts with 'r2.' or 'opt.' are replaced.  Run after v2_export.py, then `npm run data:sync`."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
ROOT = os.path.abspath(os.path.join(HERE, '..'))
D = json.load(open(f'{OUT}/site_designs.json')); P = json.load(open(f'{OUT}/site_perf.json'))
base_path = os.path.join(ROOT, 'public', 'data', 'master_parameters.json')
M = json.load(open(base_path))
d = {x['key']: x for x in D['designs']}; r2 = d['R2']; r1 = d['R1p']; pb = P['designs']['B']
rows = [r for r in M['rows'] if not (r['id'].startswith('r2.') or r['id'].startswith('opt.'))]
for r in rows: r.setdefault('design', "R1'" if r['id'].split('.')[0] not in ('sat', 'req') else 'all')
def add(id_, name, value, unit, status, source, note='', design='R2'):
    rows.append(dict(id=id_, name=name, value=value, unit=unit, status=status, source=source, note=note, design=design))
SEL = 'data-pipeline/v2_select.py'; SW = 'data-pipeline/v2_sweep.py'
add('opt.rule', 'Selection rule for R2', 'max physical area; solar-active area not below R1\u2032; at most 64 facets; T \u2265 1 mm; Miura regime; mass \u2264 300 g; fits 100 \u00d7 100 \u00d7 30 mm with \u2265 1 mm margin', '', 'ASSUMPTION', SW, 'A chosen rule, stated before the sweep was read. Other rules select other designs (see the optimisation page).')
add('opt.xcomp', 'Miura-regime filter (x-compaction at stow)', 0.30, '', 'ASSUMPTION', SW, 'Excludes near-90\u00b0 sector angles that degenerate into a one-way accordion fold.')
add('opt.stowmargin', 'Stow margin below the thick-panel limit', 0.5, 'deg', 'ASSUMPTION', SW, 'Same as R1\u2032.')
add('r2.a', 'Facet edge a', r2['a'], 'mm', 'CALCULATED', SEL, 'Chosen by the sweep.')
add('r2.b', 'Facet edge b', r2['b'], 'mm', 'CALCULATED', SEL, 'Chosen by the sweep.')
add('r2.alpha', 'Sector angle \u03b1', r2['alpha'], 'deg', 'CALCULATED', SEL, 'Chosen by the sweep.')
add('r2.R', 'Rows', r2['R'], '', 'CALCULATED', SEL)
add('r2.C', 'Columns', r2['C'], '', 'CALCULATED', SEL)
add('r2.facets', 'Facets', r2['facets'], '', 'CALCULATED', SEL, '7 \u00d7 9; R1\u2032 has 32, R0 has 64.')
add('r2.T', 'Panel thickness T', r2['T'], 'mm', 'ASSUMPTION', 'same as R1\u2032', 'Thinner panels were swept but not selected: there is no structural check for them.')
add('r2.gap', 'Hinge gap g (revised section)', r2['g'], 'mm', 'ASSUMPTION', SEL, 'R1\u2032 uses 0.5 mm. The R2 gain depends on this revised section; it is not designed in hardware.')
add('r2.beta', 'Back bevel \u03b2 (revised section)', r2['beta'], 'deg', 'ASSUMPTION', SEL, 'R1\u2032 uses 70\u00b0. Capped at 75\u00b0, the top of the range examined in the earlier hinge study.')
add('r2.ell', 'Land \u2113', r2['ell'], 'mm', 'PLACEHOLDER', 'same as R1\u2032', 'Placeholder. A 12 \u00b5m land growth would stop the pack fitting (see r2.headroom).')
add('r2.area', 'Physical pattern area', round(r2['A'], 1), 'mm2', 'CALCULATED', SEL, f"{r2['area_vs_baseline_pct']:+.1f} % against R1\u2032 ({r1['A']:.0f} mm2); {r2['area_vs_R0_pct']:+.1f} % against R0 (63,670 mm2, which does not fit the envelope).")
add('r2.top', 'Top-face area (gap-inset)', round(r2['A_top'], 1), 'mm2', 'CALCULATED', SEL)
add('r2.active', 'Solar-active area (2.25 mm cell margin)', round(r2['A_active'], 1), 'mm2', 'CALCULATED', SEL, f"{r2['active_vs_baseline_pct']:+.1f} % against R1\u2032 ({r1['A_active']:.0f} mm2).")
add('r2.limit', 'Thick-panel fold limit (closed form)', round(r2['theta_lim'], 3), 'deg', 'CALCULATED', SEL, f"Governed by the {r2['limit_governed_by']}; the land corner is within 0.07\u00b0 of governing.")
add('r2.scan', 'Thick-panel fold limit (3-D contact scan)', r2['scan_3d_limit_deg'], 'deg', 'CALCULATED', SEL, f"{r2['scan_minus_closed_deg']:+.3f}\u00b0 against the closed form.")
add('r2.stow', 'Stow angle', round(r2['theta_stow'], 3), 'deg', 'ASSUMPTION', SEL, 'Limit minus 0.5\u00b0.')
add('r2.packW', 'Stowed width (kinematic)', round(r2['W'], 3), 'mm', 'CALCULATED', SEL)
add('r2.packL', 'Stowed length (kinematic)', round(r2['L'], 3), 'mm', 'CALCULATED', SEL)
add('r2.packH', 'Stowed height incl. 1 mm hinge allowance', round(r2['H'], 3), 'mm', 'CALCULATED', SEL, 'Allowance is a placeholder; no hinge hardware is designed.')
add('r2.bbox', 'Stowed solid bounding box (CAD)', f"{r2['solid_bbox_stow']['W']:.2f} x {r2['solid_bbox_stow']['L']:.2f} x {r2['solid_bbox_stow']['H']:.2f}", 'mm', 'CALCULATED', 'cad/verification/R2.json', 'Panels only, without the allowance. Smaller than the kinematic extents.')
add('r2.flat', 'Flat (deployed) extents', f"{r2['flat']['W']:.1f} x {r2['flat']['L']:.1f}", 'mm', 'CALCULATED', SEL, 'Wing expanded about the pack centre; root attachment not designed.')
add('r2.headroom', 'Land growth that stops the pack fitting', round(r2['land_headroom_um_zero_margin'], 1), 'um', 'CALCULATED', SEL, 'Zero stow margin. R1\u2032 has 5.7 \u00b5m. Every optimum found is tolerance-fragile.')
add('r2.fitwindow', 'Fit window (limit minus smallest angle with W \u2264 100 mm)', round(r2['fit_window_deg'], 3), 'deg', 'CALCULATED', SEL, 'The stow margin (0.5\u00b0) must stay inside this.')
add('r2.mass', 'Array mass (aluminium panels)', round(r2['mass'], 1), 'g', 'CALCULATED', SEL, 'Panels from CAD volume; hinge hardware and allowances are placeholders.')
mb = r2['mass_breakdown_g']
add('r2.mass.panels', 'Mass: aluminium panels', round(mb['panels_Al'], 1), 'g', 'CALCULATED', SEL)
add('r2.mass.hinge', 'Mass: hinge hardware', round(mb['hinge_hardware'], 1), 'g', 'PLACEHOLDER', SEL, '0.0205 g per mm of crease (same placeholder as R1\u2032).')
add('r2.mass.allow', 'Mass: release and actuator allowance', round(mb['release_and_actuator_allowance'], 1), 'g', 'PLACEHOLDER', SEL, 'Same allowance as R1\u2032.')
add('r2.mass.cells', 'Mass: cells, adhesive and wiring', round(mb['cells_and_adhesive'] + mb['wiring'], 1), 'g', 'ASSUMPTION', SEL)
add('r2.power', 'Flat-wing power, sun normal (real)', round(pb['P_flat_normal_real_W'], 2), 'W', 'ASSUMPTION', 'data-pipeline/v2_perf.py', 'Cell efficiency 0.28 (unverified), wiring 0.97; temperature and end-of-life factors are placeholders.')
add('r2.life.open', 'Orbital lifetime, array open (F10.7 150)', round(pb['drag']['life_yr_open']['150'], 2), 'yr', 'CALCULATED', 'data-pipeline/v2_perf.py', 'Tumbling mean area, Cd 2.2, NRLMSIS.')
add('r2.life.stow', 'Orbital lifetime, array stowed (F10.7 150)', round(pb['drag']['life_yr_stowed']['150'], 2), 'yr', 'CALCULATED', 'data-pipeline/v2_perf.py', f"Open-array penalty {pb['drag']['open_vs_stowed_pct_F150']:+.1f} %.")
M['rows'] = rows; M['selected'] = 'R2'; M['note'] = "Rows marked design R1' are the v1.0 baseline. Rows marked R2 are the v2.0 optimised design. R2 exists as an optimisation and CAD result only: no hardware, no FEA."
json.dump(M, open(f'{OUT}/master_parameters.json', 'w'), indent=1)
print('master table', len(rows), 'rows (R2 rows:', sum(1 for r in rows if r['id'].startswith(('r2.', 'opt.'))), ')')
