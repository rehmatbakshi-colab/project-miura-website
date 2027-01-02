"""Export site-ready JSON for Miura 2.0: out/site_designs.json, out/site_optimisation.json, out/site_perf.json.  Run after v2_sweep.py, v2_select.py, v2_perf.py (and cad/build_all.py for the CAD verification block)."""
import os, sys, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE)
import numpy as np
import v2_lib as V, miura_lib as L, corr_model as M

KEY = {"R1'": 'R1p', 'R0': 'R0', 'A': 'RA', 'B': 'R2', 'C': 'RC', 'D': 'RD', 'E': 'RE'}
LABEL = {'R1p': "R1′ baseline", 'R0': 'R0 original', 'RA': 'Candidate A', 'R2': 'R2 selected (candidate B)', 'RC': 'Candidate C', 'RD': 'Candidate D (rejected)', 'RE': 'Candidate E (rejected)'}
cand = json.load(open('out/v2_candidates.json')); sw = json.load(open('out/v2_sweep.json')); relax = json.load(open('out/v2_relax.json')); perf = json.load(open('out/v2_perf.json'))
designs = []
for c in cand['candidates']:
    k = KEY[c['name']]; d = dict(key=k, label=LABEL[k], candidate=c['name'], role=c['role'])
    for f in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta', 'ell', 'A', 'A_top', 'A_active', 'frac', 'mass', 'W', 'L', 'H', 'crease', 'facets', 'theta_lim', 'theta_stow', 'rho_panel_limit_deg', 'gamma_back_deg', 'gamma_land_deg', 'limit_governed_by',
              'flat', 'facet_tilt_stow_deg', 'xcomp', 'notch_cutback_mm', 'hardware_contact_rho_deg', 'solid_bbox_stow', 'land_headroom_um_zero_margin', 'theta_fit_deg', 'fit_window_deg', 'scan_3d_limit_deg', 'scan_minus_closed_deg',
              'P_ideal_W', 'P_real_W', 'fits_envelope', 'area_vs_baseline_pct', 'active_vs_baseline_pct', 'area_vs_R0_pct', 'vs_theta'):
        if f in c: d[f] = c[f]
    # mass breakdown with the same accounting for every design
    P = M.PLACEHOLDERS; al = math.radians(c['alpha']); fv = M.facet_volume(c['a'], c['b'], al, c['T'], c['g'], c['beta'], c['ell'])
    panels = c['R']*c['C']*fv*P['rho_al']; hinge = c['crease']*P['crease_g_per_mm']; cells = c['A']*P['cell_cover_adhesive_g_per_mm2']; wiring = c['A']*P['wiring_g_per_mm2']
    d['mass_breakdown_g'] = dict(panels_Al=panels, hinge_hardware=hinge, release_and_actuator_allowance=P['allowances_g'], cells_and_adhesive=cells, wiring=wiring, total=panels+hinge+P['allowances_g']+cells+wiring, panels_FR4=c['R']*c['C']*fv*1.85e-3)
    try: d['cad'] = json.load(open(f"../cad/verification/{k}.json"))
    except FileNotFoundError: d['cad'] = None
    designs.append(d)
json.dump(dict(baseline=cand['baseline'], designs=designs), open('out/site_designs.json', 'w'), indent=1)

def thin(r): return {k: r[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta', 'A', 'A_active', 'mass', 'facets', 'W', 'L', 'H', 'theta_stow') if k in r}
opt = dict(constraints=sw['constraints'], grid=sw['grid'], counts=sw['counts'], n_rows_fit_envelope=sw['n_rows_fit_envelope'], n_base_combinations=sw['n_base_combinations'], n_base_feasible_thick=sw['n_base_feasible_thick'],
           best={nm: dict(area=thin(v['area']), active=thin(v['active'])) for nm, v in sw['best'].items()},
           pareto_baseline_section=[thin(r) for r in sw['pareto_stage1_le64']], pareto_revised_section=[thin(r) for r in sw['pareto_miura_T1_le64']],
           by_param={nm: {k: [dict(value=x['value'], best_area=x['best_area'], best_active=x['best_active'], n=x['n']) for x in v] for k, v in d.items()} for nm, d in sw['by_param'].items()},
           by_config_revised=sw['by_config_revised'], by_config_baseline_section=sw['by_config_baseline_section'], area_bins=sw['area_bins_miura_T1'], scatter=sw['scatter_miura_T1'][:600],
           relax_land_gap=[dict(g=x['g'], ell=x['ell'], A=x['best_le64']['A'], A_active=x['best_le64']['A_active'], A_any=x['best_any']['A'], facets_any=x['best_any']['facets'], cfg=thin(x['best_le64'])) for x in relax['land_gap'] if not x.get('none')],
           relax_height=[dict(H=x['H'], A=x['best_le64']['A'], A_any=x['best_any']['A'], cfg=thin(x['best_le64'])) for x in relax['envelope_height']])
json.dump(opt, open('out/site_optimisation.json', 'w'), indent=1); json.dump(perf, open('out/site_perf.json', 'w'), indent=1)
print('export ok', len(designs), 'designs;', {k: len(v) for k, v in opt.items() if isinstance(v, list)})
for d in designs: print(d['key'], round(d['A']), round(d['A_active']), round(d['mass']), d['facets'], [round(d['mass_breakdown_g'][k], 1) for k in ('panels_Al', 'hinge_hardware', 'cells_and_adhesive', 'total')])
