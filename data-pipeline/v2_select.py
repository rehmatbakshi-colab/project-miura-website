"""PROJECT MIURA 2.0: named candidates, verification of each (3-D interference scan, hinge hardware, solid bounding box, land headroom),
and per-candidate geometry tables.  Output: out/v2_candidates.json.  Run after v2_sweep.py."""
import os, sys, math, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); os.makedirs('out', exist_ok=True)
import numpy as np
import v2_lib as V, v2_sweep as S, miura_lib as L, corr_thick as CT, corr_model as M

def dp(d): return V.design_point(d['a'], d['b'], d['alpha'], d['R'], d['C'], d['T'], d['g'], d['ell'], d['beta'])

def pick(D, idx, key='A', cond=None):
    m = idx if cond is None else idx[cond]
    return S.row(D, m[np.argmax(D[key][m])])

def verify(c, scan=True):
    """add verification data to a candidate dict c (keys a,b,alpha,R,C,T,g,beta,ell)."""
    a, b, al_deg, R, C, T, g, be, ell = (c[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta', 'ell'))
    al = math.radians(al_deg)
    base = V.base_design(a, b, al_deg, T, g, ell, V.STOW_MARGIN_DEG, be)
    th_lim, th_st = base['theta_lim'], base['theta_stow']
    ph = V.design_point(a, b, al_deg, R, C, T, g, ell, be)
    c.update({k: ph[k] for k in ('A', 'A_active', 'mass', 'W', 'L', 'H', 'crease', 'facets', 'P_ideal_W', 'P_real_W', 'fits_envelope')})
    sa = math.sin(al); c['A_top'] = R*C*max(0, b*sa-g)*max(0, a*sa-g)/sa; c['frac'] = base['frac']
    c['theta_lim'], c['theta_stow'] = th_lim, th_st
    rho = CT.rho_closed_form(T, g, be, ell); c['rho_panel_limit_deg'] = rho
    xb = g/2 + (T-ell)*math.tan(math.radians(be)); gb = math.degrees(math.atan(T/xb)); gl = math.degrees(math.atan(ell/(g/2)))
    c['gamma_back_deg'], c['gamma_land_deg'] = gb, gl; c['limit_governed_by'] = 'land corner' if gl >= gb else 'back corner'
    c['flat'] = dict(W=C*a*sa, L=R*b+a*math.cos(al)); c['facet_tilt_stow_deg'] = math.degrees(math.asin(math.sin(math.radians(th_st))/sa))
    c['xcomp'] = 1-base['s']/(a*sa)
    cut = M.notch_cutback(T, g); hw = CT.hardware_rho(T, g, be, ell, cut=cut)
    c['notch_cutback_mm'] = cut; c['hardware_contact_rho_deg'] = hw; c['hardware_limits'] = bool(hw is not None and hw < rho)
    # solid bounding box of the thick facets at the stow angle
    X = np.vstack(L.prisms_rc(th_st, T, g, be, ell, a, b, al, R, C)); ext = X.max(0)-X.min(0)
    c['solid_bbox_stow'] = dict(W=float(ext[0]), L=float(ext[1]), H=float(ext[2]))
    c['land_headroom_um_zero_margin'] = V.land_headroom_um(a, b, al_deg, R, C, T, g, be, ell)
    thf = V.fit_angle(V.base_design(a, b, al_deg, T, g, ell, 0.0, be), R, C)
    c['theta_fit_deg'] = thf; c['fit_window_deg'] = th_lim-thf if thf is not None else None
    if scan:
        kw = dict(T=T, g=g, beta=be, ell=ell, a=a, b=b, al=al, R=R, C=C)
        t0 = time.time(); coarse = L.scan_rc(th_lim-2.0, th_lim+2.0, 0.25, **kw)
        fine = L.scan_rc(coarse-0.26, coarse+0.01, 0.01, **kw) if coarse else None
        c['scan_3d_limit_deg'] = fine; c['scan_minus_closed_deg'] = None if fine is None else fine-th_lim; c['scan_seconds'] = time.time()-t0
    # geometry table versus fold angle
    tab = []
    for th in list(np.arange(0.0, th_lim, 2.5)) + [th_st, th_lim]:
        th = float(th); u, v, t, s = V.cellvals(a, b, al, th); F = L.facet_list(th, a=a, b=b, al=al, R=R, C=C)
        nz = sum(A*max(0.0, n[2]) for q, n, A in F)
        tab.append(dict(theta=th, W=C*s, L=R*u+t, H=v+T, A_proj_normal=nz, tilt=math.degrees(math.asin(min(1.0, math.sin(math.radians(th))/sa)))))
    tab.sort(key=lambda r: r['theta']); c['vs_theta'] = tab
    return c

if __name__ == '__main__':
    t0 = time.time(); D = S.enumerate_gaps(); SS = S.subsets(D)
    base = dp(V.R1P)
    Ab, Aab = base['A'], base['A_active']
    A_R0 = dp(V.R0)['A']
    out = {}
    R1 = dict(name="R1'", role='baseline (current website design)', **{k: V.R1P[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta', 'ell')})
    R0 = dict(name='R0', role='original reference design (does not fit the envelope)', **{k: V.R0[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta', 'ell')})
    cands = [R1, R0]
    r = pick(D, SS['stage1_le64'], 'A'); cands.append(dict(name='A', role='like-for-like maximum physical area (baseline hinge section, at most 64 facets)', **{k: r[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta')}, ell=0.10))
    idx = SS['miura_T1_le64']; ok = D['A_active'][idx] >= Aab
    r = pick(D, idx, 'A', ok); cands.append(dict(name='B', role='SELECTED: maximum physical area with revised hinge section; solar-active area not below baseline; at most 64 facets', **{k: r[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta')}, ell=0.10))
    r = pick(D, idx, 'A_active'); cands.append(dict(name='C', role='maximum solar-active area with revised hinge section (at most 64 facets)', **{k: r[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta')}, ell=0.10))
    r = pick(D, SS['miura_T1'], 'A'); cands.append(dict(name='D', role='maximum physical area with no facet cap (rejected: facet count, hinge length, mass)', **{k: r[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta')}, ell=0.10))
    r = pick(D, SS['robust_T1_le64'], 'A'); cands.append(dict(name='E', role='maximum area if the Miura regime is not enforced (near-90 degree sector angle: a one-way accordion fold, rejected as a different architecture)', **{k: r[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta')}, ell=0.10))
    for c in cands:
        c['scan_requested'] = c['name'] in ("R1'", 'A', 'B', 'C')
        verify(c, scan=c['scan_requested'] and c['name'] != 'R0')
        print(c['name'], {k: (round(v, 3) if isinstance(v, float) else v) for k, v in c.items() if k in ('a', 'b', 'alpha', 'R', 'C', 'g', 'beta', 'T', 'A', 'A_active', 'mass', 'W', 'L', 'H', 'theta_lim', 'theta_stow', 'scan_3d_limit_deg', 'land_headroom_um_zero_margin', 'fit_window_deg', 'xcomp', 'fits_envelope')}, flush=True)
    for c in cands:
        c['area_vs_baseline_pct'] = 100*(c['A']/Ab-1); c['active_vs_baseline_pct'] = 100*(c['A_active']/Aab-1); c['area_vs_R0_pct'] = 100*(c['A']/A_R0-1)
    out['baseline'] = dict(A=Ab, A_active=Aab); out['candidates'] = cands; out['elapsed_s'] = time.time()-t0
    json.dump(out, open('out/v2_candidates.json', 'w'), indent=1); print('done', round(time.time()-t0), 's')
