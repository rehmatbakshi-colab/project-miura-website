"""PROJECT MIURA 2.0: solar (with self-shading), projected area / drag lifetime and first-order structural scaling for the named candidates.
Same methods and constants as the R1' pipeline (build_power.py, build_drag.py).  Output: out/v2_perf.json.  Run after v2_select.py."""
import os, sys, math, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); os.makedirs('out', exist_ok=True)
import numpy as np, pymsis
import v2_lib as V, miura_lib as L, corr_model as M

cands = {c['name']: c for c in json.load(open('out/v2_candidates.json'))['candidates']}
USE = ["R1'", 'R0', 'A', 'B', 'C']
K = L.ETA*L.G0*1e-6            # W per mm2 at normal incidence
WIRING, EXTRA = 0.97, 0.92*0.90
def sun(polar, az): r = math.radians(polar); z = math.radians(az); return np.array([math.sin(r)*math.cos(z), math.sin(r)*math.sin(z), math.cos(r)])
t0 = time.time(); out = dict(method='z-buffer self-shading (px 0.5 mm), cells face +z; flat reference = same facets laid flat; hemisphere = 60 Fibonacci directions', eta=L.ETA, G0=L.G0, wiring=WIRING, placeholders_temp_eol=EXTRA, designs={})
H60 = L.fib_hemi(60)
for nm in USE:
    c = cands[nm]; a, b, al, R, C = c['a'], c['b'], math.radians(c['alpha']), c['R'], c['C']; th_st = c['theta_stow']; frac = c['frac']; Atot = c['A']
    def P(th, d):
        F = L.facet_list(th, a=a, b=b, al=al, R=R, C=C); un, vis = L.lit_area(F, d, px=0.5); return un, vis
    r = dict(A=Atot, frac=frac, A_active=c['A_active'], P_flat_normal_ideal_W=Atot*K, P_flat_normal_real_W=Atot*K*frac*WIRING)
    ths = [t for t in (0.0, 15.0, 30.0, 45.0, 55.0, 60.0) if t < th_st-0.5] + [th_st]
    dirs = {'normal': sun(0, 0), 'x30': sun(30, 0), 'x60': sun(60, 0), 'y30': sun(30, 90), 'y60': sun(60, 90)}
    sw = []
    for th in ths:
        row = dict(theta=round(th, 4))
        for dn, d in dirs.items():
            un, vis = P(th, d); flat = Atot*max(0.0, d[2])
            row[dn] = dict(unshaded_mm2=un, lit_mm2=vis, flat_mm2=flat, effective_illuminated_active_mm2=vis*frac, power_real_W=vis*K*frac*WIRING)
        sw.append(row)
    r['fold_sweep'] = sw
    hs = {}
    for th in sorted({15.0, 30.0, th_st}):
        pf = []; pl = []
        for d in H60:
            un, vis = P(th, d); pf.append(vis); pl.append(Atot*d[2])
        pf = np.array(pf); pl = np.array(pl)
        hs[str(round(th, 3))] = dict(mean_lit_over_flat=float(pf.mean()/pl.mean()), frac_dirs_folded_better=float(np.mean(pf > pl)), mean_lit_mm2=float(pf.mean()), mean_flat_mm2=float(pl.mean()))
    r['hemisphere'] = hs
    out['designs'][nm] = r; print(nm, 'solar', round(time.time()-t0), 's', {k: round(v['mean_lit_over_flat'], 3) for k, v in hs.items()}, flush=True)
# ---------------- drag: projected area and lifetime (NRLMSIS), mass from each design
M_BUS, CD = 3.7, 2.2
alts = np.arange(150, 601, 10.0); d0 = np.array([np.datetime64('2026-06-21T12:00')])
def prof(f):
    o = pymsis.calculate(d0, [0, 90, 180, 270], [-60, -30, 0, 30, 60], list(alts), f107s=[f], f107as=[f], aps=[[15]*7]); return np.log(o[0, :, :, :, 0].mean(axis=(0, 1)))
F = [70, 100, 150, 200]; PR = np.array([prof(f) for f in F]); MU, RE = 3.986004418e14, 6378.137e3
def rho(h, f): lr = [np.interp(h, alts, PR[i]) for i in range(len(F))]; return math.exp(np.interp(f, F, lr))
def life(A, m, Cd=CD, f=150.0, h0=500.0, dt=2.0):
    h = h0; t = 0.0
    while h > 150 and t < 365.25*60:
        a_ = RE+h*1e3; h += -Cd*A/m*rho(h, f)*math.sqrt(MU*a_)*dt*86400/1e3; t += dt
    return t/365.25
A_body = L.tumble([], n=200); out['A_body_tumble_m2'] = A_body; out['drag_assumptions'] = dict(m_bus_kg=M_BUS, Cd=CD, mounting='wing root on the +X face, as in the R1 drag model', tumbling_directions=200, orbit='500 km circular, NRLMSIS 21 June 2026, Ap 15, constant F10.7')
bare = {str(f): life(A_body, M_BUS, f=f) for f in F}; out['bare_bus_life_yr'] = bare
for nm in USE:
    c = cands[nm]; a, b, al, R, C = c['a'], c['b'], math.radians(c['alpha']), c['R'], c['C']; th_st = c['theta_stow']; m = M_BUS+c['mass']/1e3
    Q = lambda th: L.wing_quads(th, a, b, al, R, C)
    Ast = L.tumble(Q(th_st), n=200); Aop = L.tumble(Q(0.0), n=200)
    d = out['designs'][nm]; d['drag'] = dict(m_total_kg=m, A_tumble_stowed_m2=Ast, A_tumble_open_m2=Aop, life_yr_stowed={str(f): life(Ast, m, f=f) for f in F}, life_yr_open={str(f): life(Aop, m, f=f) for f in F},
                                              open_vs_stowed_pct_F150=100*(life(Aop, m)/life(Ast, m)-1), nose_on_open_m2=L.area_dir(Q(0.0), np.array([0, 0, 1.0]))*1e-6, broadside_open_m2=L.area_dir(Q(0.0), np.array([0, 1.0, 0]))*1e-6, edge_on_open_m2=L.area_dir(Q(0.0), np.array([1.0, 0, 0]))*1e-6)
    # first-order structural scaling (NOT an analysis): quasi-static root reaction per g for the deployed wing, using the centroid of the flat wing
    flat = c['flat']; mg = c['mass']/1e3*9.81
    d['structural_scaling'] = dict(array_mass_g=c['mass'], wing_centroid_from_root_mm=flat['W']/2, root_moment_Nm_per_g=mg*(flat['W']/2)/1e3, root_force_N_per_g=mg, panel_bending_stiffness_ratio_vs_R1p=(c['T']/1.0)**3,
                                    note='mass x 9.81 m/s2 x centroid distance for one g applied normal to the wing; no load factor is claimed, because no launch provider or vehicle is defined; not a stress or deflection result')
    print(nm, 'drag', round(time.time()-t0), 's', d['drag']['life_yr_open']['150'], d['drag']['life_yr_stowed']['150'], flush=True)
json.dump(out, open('out/v2_perf.json', 'w'), indent=1, default=float); print('done', round(time.time()-t0))
