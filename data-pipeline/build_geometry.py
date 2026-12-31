import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); os.makedirs('out', exist_ok=True)
import json, math, numpy as np
import miura_lib as L
p = L.R1P; a, b, al = p['a'], p['b'], math.radians(p['alpha_deg']); R, C = p['R'], p['C']
T, g, beta, ell = p['T'], p['g'], p['beta'], p['ell']
th_lim, z, s_, rho_lim = L.CT.theta_limit(T, g, beta, ell, al)
th_stow = th_lim - 0.5
# ---------- A. equation verification (independent numerical check from vertex coordinates)
def check(th, a=a, b=b, al=al, R=R, C=C):
    u, v, t, s = L.cell(th, a, b, al); P = L.verts(th, a, b, al, R, C); F = L.facet_list(th, a=a, b=b, al=al, R=R, C=C)
    th_r = math.radians(th)
    rho_a = 2*math.asin(math.sin(th_r)/math.sin(al)); rho_b = 2*math.asin(math.tan(th_r)/math.tan(al))
    # edge lengths / interior angle / planarity
    ea, eb, ang, plan = [], [], [], []
    for i in range(C):
        for j in range(R):
            q = np.array([P[i, j], P[i+1, j], P[i+1, j+1], P[i, j+1]])
            e01 = np.linalg.norm(q[1]-q[0]); e12 = np.linalg.norm(q[2]-q[1]); ea.append(e01); eb.append(e12)
            c = (q[1]-q[0])@(q[3]-q[0])/(e01*np.linalg.norm(q[3]-q[0])); ang.append(math.degrees(math.acos(max(-1, min(1, c)))))
            n = np.cross(q[1]-q[0], q[3]-q[0]); n /= np.linalg.norm(n); plan.append(abs((q[2]-q[0])@n))
    # fold angles between neighbouring facets (normals oriented to +z)
    N = {(i, j): F[i*R+j][1] for i in range(C) for j in range(R)}
    def ang_n(n1, n2): return math.degrees(math.acos(max(-1, min(1, n1@n2))))
    za = [ang_n(N[i, j], N[i, j+1]) for i in range(C) for j in range(R-1)]      # shared edge length a (zigzag)
    sb = [ang_n(N[i, j], N[i+1, j]) for i in range(C-1) for j in range(R)]      # shared edge length b (straight)
    W, Ln, H = L.extents(th, a, b, al, R, C)
    return dict(theta=th, u=u, v=v, t=t, s=s, cell_width=2*s, cell_length=2*u, cell_height=v, W=W, L=Ln, H=H,
                facet_tilt_deg=math.degrees(math.asin(math.sin(th_r)/math.sin(al))),
                rho_a_eq_deg=math.degrees(rho_a), rho_b_eq_deg=math.degrees(rho_b),
                fold_zigzag_from_vertices_deg=[min(za), max(za)], fold_straight_from_vertices_deg=[min(sb), max(sb)],
                max_edge_a_err=float(max(abs(np.array(ea)-a))), max_edge_b_err=float(max(abs(np.array(eb)-b))),
                interior_angle_deg=[min(ang), max(ang)], max_planarity_err_mm=float(max(plan)),
                thick_panel_achievable=bool(th <= th_lim), within_stow_margin=bool(th <= th_stow))
ver = {'R1p': {str(th): check(th) for th in (30.0, 50.0, 56.0 - 1e-9)}}
ver['R1p']['56'] = ver['R1p'].pop(str(56.0-1e-9)); ver['R1p']['56']['note'] = 'theta = 56 deg equals alpha: zero-thickness flat-folded limit (s -> 0); evaluated at 56 - 1e-9 deg'
ver['R0_reference'] = {str(th): check(th, 60.0, 20.0, al, 8, 8) for th in (30.0, 50.0)}
ver['R0_reference']['56'] = check(56.0-1e-9, 60.0, 20.0, al, 8, 8)
# validity: cos(alpha)/cos(theta) <= 1  <=>  theta <= alpha ; theta must be >= 0
ver['validity'] = dict(condition='theta <= alpha (cos alpha / cos theta <= 1), 0 <= theta < 90 deg', alpha_deg=p['alpha_deg'], theta_max_zero_thickness_deg=p['alpha_deg'])
json.dump(ver, open('out/geometry_verification.json', 'w'), indent=1)
for k, v in ver['R1p'].items(): print(k, {x: (round(y, 5) if isinstance(y, float) else y) for x, y in v.items() if x in ('u','v','t','s','W','L','H','facet_tilt_deg','rho_a_eq_deg','rho_b_eq_deg','fold_zigzag_from_vertices_deg','fold_straight_from_vertices_deg','max_edge_a_err','max_edge_b_err','interior_angle_deg','max_planarity_err_mm','thick_panel_achievable')})
# ---------- B. thick-panel limit for R1' (closed form, 3-D scan, sensitivities)
kw = dict(T=T, g=g, beta=beta, ell=ell, a=a, b=b, al=al, R=R, C=C)
coarse = L.scan_rc(th_lim-1.0, th_lim+1.0, 0.25, **kw); fine = L.scan_rc(coarse-0.26, coarse+0.01, 0.01, **kw)
land = {}
for l_ in (0.0, 0.05, 0.10, 0.15, 0.20):
    land[str(l_)] = {str(g_): L.CT.theta_limit(T, g_, beta, l_, al)[0] for g_ in (0.5, 0.75, 1.0)}
thick = dict(T=T, g=g, beta=beta, ell=ell, alpha=p['alpha_deg'], limit_closed_form_deg=th_lim, limit_3D_scan_deg=fine, stow_margin_deg=0.5, theta_stow_deg=th_stow,
             limit_zeroThickness_deg=p['alpha_deg'], land_cap_deg=math.degrees(math.asin(math.sin(al)*math.sin(math.radians(90)-math.atan(ell/(g/2)))) ),
             land_gap_table=land,
             sensitivity=dict(dT_p0p1=L.CT.theta_limit(T+0.1, g, beta, ell, al)[0]-th_lim, dg_p0p1=L.CT.theta_limit(T, g+0.1, beta, ell, al)[0]-th_lim,
                              dell_p0p02=L.CT.theta_limit(T, g, beta, ell+0.02, al)[0]-th_lim, dbeta_m2=L.CT.theta_limit(T, g, beta-2, ell, al)[0]-th_lim))
json.dump(thick, open('out/thick_limit.json', 'w'), indent=1); print(thick)
# ---------- C. geometry sweep
rows = []
for th in list(np.arange(0, 56.0, 1.0)) + [th_stow, th_lim, 55.99]:
    th = float(th); W, Ln, H = L.extents(th, a, b, al, R, C); u, v, t, s = L.cell(th, a, b, al)
    rows.append(dict(theta=round(th, 4), W=W, L=Ln, H=H, H_with_hw=H+T, u=u, v=v, t=t, s=s, tilt=math.degrees(math.asin(math.sin(math.radians(th))/math.sin(al))),
                     rho_a=math.degrees(2*math.asin(math.sin(math.radians(th))/math.sin(al))), rho_b=math.degrees(2*math.asin(min(1.0, math.tan(math.radians(th))/math.tan(al)))),
                     thick_ok=bool(th <= th_lim)))
rows.sort(key=lambda r: r['theta']); json.dump(rows, open('out/geometry_sweep.json', 'w'), indent=1)
print('stow', th_stow, L.extents(th_stow), 'lim', th_lim)
