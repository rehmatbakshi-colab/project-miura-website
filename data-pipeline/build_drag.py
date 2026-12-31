import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); os.makedirs('out', exist_ok=True)
import json, math, numpy as np, time, pymsis
import miura_lib as L, corr_model as M
p = L.R1P; a, b, al, R, C = p['a'], p['b'], math.radians(p['alpha_deg']), p['R'], p['C']
th_stow = json.load(open('out/thick_limit.json'))['theta_stow_deg']
mass = json.load(open('out/mass.json')) if False else None
des = M.design(a, b, p['alpha_deg'], R, C, p['T'], p['g'], p['beta'], p['ell'], 0.5)
M_BUS = 3.7; M_ARR = des['mass_total']/1e3; M_TOT = M_BUS+M_ARR; CD = 2.2
Q = lambda th: L.wing_quads(th, a, b, al, R, C)
t0 = time.time(); out = dict(th_stow=th_stow, m_bus=M_BUS, m_array=M_ARR, m_total=M_TOT, cd=CD, mounting='wing root on the +X face (x = 50 mm), centred on the 340.5 mm length, as in the project drag model; R1 stowed pack treated as the same wing at the stow angle')
ths = [0.0, 10.0, 20.0, 30.0, 40.0, th_stow]
A_body = L.tumble([], n=300); out['A_body_tumble_m2'] = A_body; out['A_body_closed_form_m2'] = (2*100*100+4*100*340.5)/4*1e-6
out['tumble_vs_theta'] = {str(round(t, 3)): L.tumble(Q(t), n=300) for t in ths}; print('tumble', time.time()-t0, out['tumble_vs_theta'], flush=True)
brk = {}
for nm, d in (('nose_on_+Z', [0, 0, 1]), ('broadside_+Y', [0, 1, 0]), ('edge_on_+X', [1, 0, 0])):
    brk[nm] = {str(round(t, 3)): L.area_dir(Q(t), np.array(d, float))*1e-6 for t in ths}
out['attitude_area_m2'] = brk
# projected area versus ram direction (x-z and y-z planes), 0..180 deg
dirc = {}
for t in (0.0, 25.0, th_stow):
    dirc[str(round(t, 3))] = {}
    for plane in ('xz', 'yz'):
        rows = []
        for ang in range(0, 181, 10):
            r = math.radians(ang); d = np.array([math.sin(r), 0, math.cos(r)]) if plane == 'xz' else np.array([0, math.sin(r), math.cos(r)])
            rows.append(dict(angle=ang, area_m2=L.area_dir(Q(t), d)*1e-6, wing_only_m2=L.area_dir(Q(t), d, with_body=False)*1e-6))
        dirc[str(round(t, 3))][plane] = rows
out['area_vs_direction'] = dirc; print('dir', time.time()-t0, flush=True)
# ---- decay (NRLMSIS via pymsis, constant F10.7 and 11-year cycle) -- same method as the correction workflow
alts = np.arange(150, 601, 10.0); d0 = np.array([np.datetime64('2026-06-21T12:00')])
def prof(f):
    o = pymsis.calculate(d0, [0, 90, 180, 270], [-60, -30, 0, 30, 60], list(alts), f107s=[f], f107as=[f], aps=[[15]*7]); return np.log(o[0, :, :, :, 0].mean(axis=(0, 1)))
F = [70, 100, 150, 200]; PR = np.array([prof(f) for f in F]); MU, RE = 3.986004418e14, 6378.137e3
def rho(h, f): lr = [np.interp(h, alts, PR[i]) for i in range(len(F))]; return math.exp(np.interp(f, F, lr))
def life(A, m, Cd=CD, f=lambda t: 150.0, h0=500.0, dt=2.0):
    h = h0; t = 0.0
    while h > 150 and t < 365.25*60:
        a_ = RE+h*1e3; h += -Cd*A/m*rho(h, f(t))*math.sqrt(MU*a_)*dt*86400/1e3; t += dt
    return t/365.25
A = out['tumble_vs_theta']
cases = {'bare bus (3.7 kg, no array)': (A_body, M_BUS), 'bus + stowed array': (A[str(round(th_stow, 3))], M_TOT), 'bus + array at 25 deg': (L.tumble(Q(25.0), n=300), M_TOT), 'bus + array open flat': (A['0.0'], M_TOT)}
res = {}
for nm, (Ar, m) in cases.items():
    r = dict(A=Ar, m=m, ballistic_coeff=m/(CD*Ar), const={str(f): life(Ar, m, f=lambda t, f=f: f) for f in F},
             cycle_by_start_phase_deg={str(ph): life(Ar, m, f=lambda t, ph=ph: 135+65*math.cos(2*math.pi*(t/365.25)/11.0+math.radians(ph))) for ph in (0, 90, 180, 270)},
             Cd2p0=life(Ar, m, Cd=2.0), Cd2p6=life(Ar, m, Cd=2.6))
    res[nm] = r; print(nm, r, flush=True)
out['life'] = res
so, ss, sb = res['bus + array open flat'], res['bus + stowed array'], res['bare bus (3.7 kg, no array)']
out['open_vs_stowed_pct'] = {f: (so['const'][f]/ss['const'][f]-1)*100 for f in ss['const']}
out['open_vs_stowed_pct_cycle'] = {ph: (so['cycle_by_start_phase_deg'][ph]/ss['cycle_by_start_phase_deg'][ph]-1)*100 for ph in ss['cycle_by_start_phase_deg']}
out['stowed_vs_bare_pct'] = {f: (ss['const'][f]/sb['const'][f]-1)*100 for f in sb['const']}
out['attitude_life_open_flat_F150_yr'] = {nm: life(A_*1.0, M_TOT) for nm, A_ in (('tumbling', A['0.0']), ('nose-on', brk['nose_on_+Z']['0.0']), ('broadside', brk['broadside_+Y']['0.0']), ('edge-on', brk['edge_on_+X']['0.0']))}
json.dump(out, open('out/drag.json', 'w'), indent=1, default=float); print(time.time()-t0)
