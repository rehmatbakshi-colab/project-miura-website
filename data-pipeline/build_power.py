import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); os.makedirs('out', exist_ok=True)
import json, math, numpy as np, time
import miura_lib as L, corr_model as M
p = L.R1P; a, b, al, R, C = p['a'], p['b'], math.radians(p['alpha_deg']), p['R'], p['C']
th_lim = json.load(open('out/thick_limit.json'))['limit_closed_form_deg']; th_stow = th_lim-0.5
A_tot = R*C*a*b*math.sin(al)
pack = M.inset_fraction(a, b, al, 2.25); wiring = 0.97; FAC = pack*wiring; EXTRA = 0.92*0.90
k = L.ETA*L.G0*1e-6   # W per mm2 normal incidence
def sun(polar, az): r = math.radians(polar); z = math.radians(az); return np.array([math.sin(r)*math.cos(z), math.sin(r)*math.sin(z), math.cos(r)])
def P(th, d):
    F = L.facet_list(th, a=a, b=b, al=al, R=R, C=C); un, vis = L.lit_area(F, d); return un*k, vis*k
out = dict(A_total_mm2=A_tot, packing=pack, wiring=wiring, placeholders_temp_eol=EXTRA, eta=L.ETA, G0=L.G0, P_flat_normal_ideal_W=A_tot*k, th_stow=th_stow, th_lim=th_lim)
t0 = time.time()
# 1. fold-angle sweep: normal sun and 30/60 deg off-normal toward +x and +y
ths = [float(x) for x in np.arange(0, 50.0, 2.5)] + [th_stow]
dirs = {'normal': sun(0, 0), 'x30': sun(30, 0), 'x60': sun(60, 0), 'y30': sun(30, 90), 'y60': sun(60, 90)}
sweep = []
for th in ths:
    r = dict(theta=th)
    for nm, d in dirs.items():
        un, vis = P(th, d); flat = A_tot*k*max(0, d[2]); r[nm] = dict(unshaded=un, shaded=vis, flat=flat)
    sweep.append(r)
out['fold_sweep'] = sweep; print('sweep', time.time()-t0, flush=True)
# 2. polar-angle matrix at selected fold angles, two azimuth planes
mat = {}
for th in (0.0, 10.0, 20.0, 30.0, 40.0, th_stow):
    mat[str(round(th, 3))] = {}
    for az in (0, 90):
        rows = []
        for pol in (0, 15, 30, 45, 60, 75, 85):
            un, vis = P(th, sun(pol, az)); rows.append(dict(polar=pol, unshaded=un, shaded=vis, flat=A_tot*k*math.cos(math.radians(pol))))
        mat[str(round(th, 3))][str(az)] = rows
out['polar_matrix'] = mat; print('matrix', time.time()-t0, flush=True)
# 3. hemisphere statistics: folded vs flat over sun directions in the upper hemisphere (cells face +z)
H = L.fib_hemi(200); hs = {}
for th in (10.0, 20.0, 30.0, 40.0, th_stow):
    pf = []; pl = []
    for d in H:
        un, vis = P(th, d); pf.append(vis); pl.append(A_tot*k*d[2])
    pf = np.array(pf); pl = np.array(pl); polar = np.degrees(np.arccos(H[:, 2]))
    hs[str(round(th, 3))] = dict(mean_folded=float(pf.mean()), mean_flat=float(pl.mean()), ratio=float(pf.mean()/pl.mean()), frac_folded_gt_flat=float((pf > pl*1.0000001).mean()),
                                 min_polar_where_folded_gt_flat=float(polar[pf > pl*1.0000001].min()) if (pf > pl*1.0000001).any() else None, max_gain=float((pf/np.maximum(pl, 1e-9)).max()))
out['hemisphere'] = hs; print('hemi', time.time()-t0, flush=True)
json.dump(out, open('out/power.json', 'w'), indent=1)
print(json.dumps({kk: vv for kk, vv in hs.items()}, indent=1)); print(sweep[-1]['normal'], out['P_flat_normal_ideal_W'], FAC)
