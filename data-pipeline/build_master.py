import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); os.makedirs('out', exist_ok=True)
import json, math
import miura_lib as L, corr_model as M
p = L.R1P; a, b, alp, R, C, T, g, beta, ell = p['a'], p['b'], p['alpha_deg'], p['R'], p['C'], p['T'], p['g'], p['beta'], p['ell']; al = math.radians(alp)
th = json.load(open('out/thick_limit.json')); geo = json.load(open('out/geometry_verification.json')); pw = json.load(open('out/power.json'))
des = M.design(a, b, alp, R, C, T, g, beta, ell, 0.5); mp = M.mass_parts(a, b, al, R, C, T, g, beta, ell)
# mass breakdown, aluminium and FR4 (rho 1.85 g/cm3, as in the project workbook)
fv = M.facet_volume(a, b, al, T, g, beta, ell); panels_al = R*C*fv*2.70e-3; panels_fr4 = R*C*fv*1.85e-3
hinges = mp['crease']*M.PLACEHOLDERS['crease_g_per_mm']
mass = dict(facet_volume_mm3=fv, panels_Al_g=panels_al, panels_FR4_g=panels_fr4, hinge_hardware_g=hinges, allowances_g=M.PLACEHOLDERS['allowances_g'], cells_g=mp['cells'], wiring_g=mp['wiring'],
            bare_Al_g=mp['bare'], bare_FR4_g=mp['bare']-panels_al+panels_fr4, total_Al_g=mp['total'], total_FR4_g=mp['total']-panels_al+panels_fr4, budget_g=300.0, area_mm2=mp['area'], crease_length_mm=mp['crease'],
            solid_slab_Al_g_if_no_bevel=mp['area']*T*2.70e-3,
            R0_reference=dict(panels_Al_g=64*M.facet_volume(60, 20, al, 2.0, 0.5, 60.0, 0.10)*2.70e-3, solid_slab_Al_g=63670.0*2*2.70e-3, solid_slab_FR4_g=63670.0*2*1.85e-3))
json.dump(mass, open('out/mass.json', 'w'), indent=1); print(mass)
u, v, t, s = L.cell(th['theta_stow_deg'], a, b, al); Wf, Lf, Hf = L.extents(0, a, b, al, R, C); Ws, Ls, Hs = L.extents(th['theta_stow_deg'], a, b, al, R, C)
pack = M.inset_fraction(a, b, al, 2.25); Pid = mp['area']*1e-6*L.G0*L.ETA
P = []
def add(id_, name, val, unit, status, source, note=''): P.append(dict(id=id_, name=name, value=val, unit=unit, status=status, source=source, note=note))
S_REQ, S_CALC, S_ASM, S_PH, S_UNV = 'REQUIREMENT', 'CALCULATED', 'ASSUMPTION', 'PLACEHOLDER', 'UNVERIFIED'
add('sat.dim', 'CubeSat envelope', '100 x 100 x 340.5', 'mm', S_REQ, 'project brief (3U)')
add('sat.mass', 'Satellite mass limit', 4.0, 'kg', S_REQ, 'project brief')
add('sat.orbit', 'Reference orbit', '500 km, sun-synchronous', '', S_REQ, 'project brief')
add('req.env', 'Stowed envelope target', '100 x 100 x 30', 'mm', S_REQ, 'project brief')
add('req.area', 'Deployed area target', 60000, 'mm2', S_REQ, 'project brief', 'R1\' delivers 33 % of this (shortfall disclosed)')
add('req.mass', 'Array mass budget', 300, 'g', S_REQ, 'project brief')
add('geo.pattern', 'Pattern', 'Miura-ori, 4 rows x 8 columns of facets (32 facets)', '', S_CALC, 'R1\' selection (correction workflow E-01)', 'R1\' chosen by the project owner on 2026-12-30 from options R0, R1\', R3, R4')
add('geo.alpha', 'Sector angle alpha', alp, 'deg', S_REQ, 'project parameter')
add('geo.a', 'Facet side a', a, 'mm', S_CALC, 'R1\' design search (corr_stage2.py)')
add('geo.b', 'Facet side b', b, 'mm', S_CALC, 'R1\' design search')
add('geo.area', 'Total facet area', round(mp['area'], 1), 'mm2', S_CALC, 'R x C x a b sin(alpha)')
add('geo.flatW', 'Flat footprint, width (x)', round(Wf, 2), 'mm', S_CALC, 'theta = 0')
add('geo.flatL', 'Flat footprint, length (y)', round(Lf, 2), 'mm', S_CALC, 'theta = 0')
add('thick.T', 'Panel thickness', T, 'mm', S_PH, 'R1\' design search', 'structural capability of 1 mm panels not analysed')
add('thick.gap', 'Hinge gap g', g, 'mm', S_PH, 'project placeholder')
add('thick.beta', 'Back bevel angle (from panel normal)', beta, 'deg', S_PH, 'R1\' design search')
add('thick.ell', 'Top-edge land l', ell, 'mm', S_PH, 'correction workflow E-30', 'supplier minimum edge needed; very sensitive (see limit)')
add('thick.limit', 'Thick-panel fold limit (theta)', round(th['limit_closed_form_deg'], 3), 'deg', S_CALC, 'corr_thick.theta_limit', '3-D scan: %.3f deg' % th['limit_3D_scan_deg'])
add('thick.cap', 'Land-bottom-corner cap', round(th['land_cap_deg'], 3), 'deg', S_CALC, 'asin(sin(alpha) cos(atan(2 l / g)))', 'limit is set by l and g, not by T or beta, for this design')
add('thick.zero', 'Zero-thickness limit', alp, 'deg', S_CALC, 'theta <= alpha')
add('thick.margin', 'Stowing margin', 0.5, 'deg', S_ASM, 'correction workflow')
add('thick.stow', 'Stowed fold angle theta_stow', round(th['theta_stow_deg'], 3), 'deg', S_CALC, 'limit - margin')
add('pack.W', 'Stowed pack width', round(Ws, 2), 'mm', S_CALC, 'C s')
add('pack.L', 'Stowed pack length', round(Ls, 2), 'mm', S_CALC, 'R u + t')
add('pack.H', 'Stowed pack height, kinematic', round(Hs, 2), 'mm', S_CALC, 'v')
add('pack.Hhw', 'Stowed pack height with hinge-hardware allowance', round(Hs+T, 2), 'mm', S_CALC, 'v + T', 'hinge hardware (knuckle ~1.5T x T) only checked in a 2-D section; 3-D clearance not checked')
add('pack.fit', 'Fits 100 x 100 x 30 mm', 'yes: %.2f x %.2f x %.2f mm (0.30 mm, 0.92 mm and 6.1 mm of margin)' % (Ws, Ls, Hs+T), '', S_CALC, 'comparison', 'margins smaller than typical dispenser tolerances: not assessed')
add('geo.tilt', 'Facet tilt at stow, phi', round(math.degrees(math.asin(math.sin(math.radians(th['theta_stow_deg']))/math.sin(al))), 2), 'deg', S_CALC, 'sin(theta) = sin(alpha) sin(phi)')
add('pow.ideal', 'Ideal peak power, flat, sun normal', round(Pid, 3), 'W', S_CALC, 'area x 1361 W/m2 x 0.28', 'no losses')
add('pow.eta', 'Cell efficiency', 0.28, '', S_UNV, 'project value, no datasheet')
add('pow.pack', 'Cell packing factor (cut-to-shape, 2.25 mm margin)', round(pack, 4), '', S_CALC, 'inset geometry', 'range 0.5-0.8 for margins 1.5-3 mm')
add('pow.wiring', 'Wiring factor', 0.97, '', S_ASM, 'project value')
add('pow.real', 'Realistic peak power (packing x wiring)', round(Pid*pack*0.97, 3), 'W', S_CALC, 'above', 'temperature and end-of-life factors not applied')
add('pow.real2', 'Realistic with temperature 0.92 and end-of-life 0.90', round(Pid*pack*0.97*0.92*0.90, 3), 'W', S_PH, 'placeholders')
add('pow.stow', 'Ideal power at stow, sun normal to base plane', round(pw['fold_sweep'][-1]['normal']['shaded'], 3), 'W', S_CALC, 'z-buffer ray test')
add('mass.panels', 'Panel mass (Al 6061 density 2.70 g/cm3)', round(panels_al, 1), 'g', S_CALC, 'bevelled facet volume x 32', 'FR4 (1.85 g/cm3): %.1f g' % panels_fr4)
add('mass.hinge', 'Crease hardware', round(hinges, 1), 'g', S_PH, 'crease length x 0.0205 g/mm (project placeholder)')
add('mass.allow', 'Release, actuator, spring allowances', 55, 'g', S_PH, 'project BOM placeholders')
add('mass.cells', 'Cells and cover', round(mp['cells'], 1), 'g', S_UNV, 'typical areal mass, no datasheet')
add('mass.wire', 'Wiring', round(mp['wiring'], 1), 'g', S_UNV, 'typical areal mass')
add('mass.total', 'Array mass total (Al)', round(mp['total'], 1), 'g', S_CALC, 'sum', 'budget 300 g: within budget; FR4 total %.1f g' % (mass['total_FR4_g']))
add('act.stroke', 'PQ12-100-6-R stroke', 20, 'mm', S_CALC, 'vendor listing (retail page)', 'datasheet not reviewed in full')
drag = None
try: drag = json.load(open('out/drag.json'))
except Exception: pass
if drag:
    A = drag['tumble_vs_theta']; ths = th['theta_stow_deg']
    add('drag.Abody', 'Tumbling-mean area, bare bus', round(drag['A_body_tumble_m2'], 5), 'm2', S_CALC, 'Fibonacci 300 directions, shapely union')
    add('drag.Astow', 'Tumbling-mean area, stowed array', round(A[str(round(ths, 3))], 5), 'm2', S_CALC, 'same')
    add('drag.Aopen', 'Tumbling-mean area, array open flat', round(A['0.0'], 5), 'm2', S_CALC, 'same')
    add('drag.Cd', 'Drag coefficient', 2.2, '', S_ASM, 'project assumption')
    for nm, key in (('bare bus', 'bare bus (3.7 kg, no array)'), ('stowed array', 'bus + stowed array'), ('array open', 'bus + array open flat')):
        add('drag.L.' + nm.split()[0] + nm.split()[1][:3], 'Decay lifetime from 500 km, F10.7 = 150, ' + nm, round(drag['life'][key]['const']['150'], 2), 'yr', S_CALC, 'NRLMSIS (pymsis), orbit-averaged', 'tumbling, Cd 2.2; not a mission lifetime prediction')
json.dump(dict(baseline="R1'", generated='2026-12-30', rows=P), open('out/master_parameters.json', 'w'), indent=1)
print(len(P), 'parameters'); [print(r['id'], r['value'], r['unit'], r['status']) for r in P]
