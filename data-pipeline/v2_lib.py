"""PROJECT MIURA 2.0: design-space evaluation shared by the sweep, the shortlist checks and the CAD generator.
Re-uses the Rev B model (corr_model, corr_thick) so that the baseline R1' reproduces the committed numbers.
Added here (and labelled as added): the min-panel-width check in BOTH facet directions (the Rev B function checked only the b direction)."""
import os, sys, math, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import corr_model as M, corr_thick as CT

G0, ETA = M.G0, M.ETA
ENV = dict(W=100.0, L=100.0, H=30.0)          # initial stowed envelope of the project brief (mm)
MASS_BUDGET_G = 300.0
CELL_MARGIN = 2.25                             # mm, as R1'
STOW_MARGIN_DEG = 0.5
BETAS = (70, 75, 65, 60, 55, 45)               # R1' uses 70; the Rev B search range was 45-75 deg, kept here: another bevel is used only when it raises the thick-panel limit or 70 is infeasible

R0 = dict(name="R0", a=60.0, b=20.0, alpha=56.0, R=8, C=8, T=2.0, g=0.5, ell=0.10, beta=60.0)
R1P = dict(name="R1'", a=25.0, b=30.0, alpha=56.0, R=4, C=8, T=1.0, g=0.5, ell=0.10, beta=70.0)

def cellvals(a, b, al, th_deg):
    t_ = math.radians(th_deg); u = b*math.cos(t_); v = b*math.sin(t_); t = a*math.cos(al)/math.cos(t_)
    s = a*math.sqrt(max(0.0, 1-(math.cos(al)/math.cos(t_))**2)); return u, v, t, s

def theta_limit2(al, T, g, beta, a, b, ell, wmin_back=3.0):
    """thick-panel limit (deg) or None if the section is geometrically infeasible; checks BOTH facet widths."""
    for w1 in (b*math.sin(al), a*math.sin(al)):
        xb = g/2 + (T-ell)*math.tan(math.radians(beta))
        if xb > (w1 - wmin_back)/2: return None
        if w1 - 2*(g/2+M.notch_cutback(T, g)) < wmin_back: return None
    return CT.theta_limit(T, g, beta, ell, al)[0]

def base_design(a, b, alpha_deg, T, g, ell, margin=STOW_MARGIN_DEG, beta=None):
    """per-(a,b,alpha,T) quantities that do not depend on the number of rows/columns; None if infeasible."""
    al = math.radians(alpha_deg); best = None
    for be in ([beta] if beta else BETAS):                  # BETAS lists 70 first: ties (land-governed limit) keep the R1' bevel
        l_ = theta_limit2(al, T, g, be, a, b, ell)
        if l_ is not None and (best is None or l_ > best[0] + 1e-9): best = (l_, be)
    if best is None: return None
    lim, be = best
    th = lim - margin
    if th <= 0 or th >= alpha_deg: return None
    u, v, t, s = cellvals(a, b, al, th)
    fv = M.facet_volume(a, b, al, T, g, be, ell)
    return dict(a=a, b=b, alpha=alpha_deg, T=T, g=g, ell=ell, beta=be, theta_lim=lim, theta_stow=th, u=u, v=v, t=t, s=s, facet_vol=fv,
                frac=M.inset_fraction(a, b, al, CELL_MARGIN))

def rows_for(base, Rs, Cs, env=ENV, mgn=0.0, rho=M.PLACEHOLDERS['rho_al']):
    """vectorised metrics for every R in Rs and C in Cs (meshgrid). Returns dict of flat arrays (all combos, fit flag included)."""
    P = M.PLACEHOLDERS; a, b = base['a'], base['b']; al = math.radians(base['alpha']); T = base['T']
    R, C = np.meshgrid(np.asarray(Rs, float), np.asarray(Cs, float), indexing='ij'); R = R.ravel(); C = C.ravel()
    W = C*base['s']; L = R*base['u']+base['t']; H = np.full_like(W, base['v']+T)
    A = R*C*a*b*math.sin(al); crease = R*(C-1)*b + C*(R-1)*a
    bare = R*C*base['facet_vol']*rho + crease*P['crease_g_per_mm'] + P['allowances_g']
    cells = A*P['cell_cover_adhesive_g_per_mm2']; wiring = A*P['wiring_g_per_mm2']; mass = bare+cells+wiring
    fits = (W <= env['W']-mgn) & (L <= env['L']-mgn) & (H <= env['H']-mgn*0)
    sa = math.sin(al); A_top = R*C*max(0.0, b*sa-base['g'])*max(0.0, a*sa-base['g'])/sa      # panel top-face area after the hinge-gap inset
    xcomp = np.full_like(W, 1-base['s']/(a*math.sin(al)))            # in-plane shrink along x from flat to stowed (Miura-regime indicator)
    return dict(R=R, C=C, W=W, L=L, H=H, A=A, A_active=A*base['frac'], mass=mass, crease=crease, facets=R*C, xcomp=xcomp, A_top=A_top, fits=fits)

def design_point(a, b, alpha_deg, R, C, T, g=0.5, ell=0.10, beta=None, margin=STOW_MARGIN_DEG):
    """full single-design evaluation (used for named candidates and for the baselines)."""
    base = base_design(a, b, alpha_deg, T, g, ell, margin, beta)
    if base is None: return None
    r = rows_for(base, [R], [C]); out = {k: float(v[0]) for k, v in r.items() if k != 'fits'}; out['fits_envelope'] = bool(r['fits'][0])
    out.update({k: base[k] for k in ('a', 'b', 'alpha', 'T', 'g', 'ell', 'beta', 'theta_lim', 'theta_stow', 'frac')}); out['R'] = R; out['C'] = C; out['facets'] = R*C
    out['P_ideal_W'] = out['A']*1e-6*G0*ETA; out['P_real_W'] = out['P_ideal_W']*base['frac']*M.PLACEHOLDERS['wiring_factor']
    return out

def fit_angle(base, R, C, env=ENV, mgn=0.0, T=None):
    """smallest theta (deg) at which the pack fits the envelope: the pack gets narrower as theta rises (W falls); L, H checked too."""
    a, b = base['a'], base['b']; al = math.radians(base['alpha']); T = base['T'] if T is None else T
    def fit(th):
        u, v, t, s = cellvals(a, b, al, th); return (C*s <= env['W']-mgn) and (R*u+t <= env['L']-mgn) and (v+T <= env['H'])
    lo, hi = 0.0, base['alpha']-1e-6
    if not fit(base['theta_lim']): return None
    # scan down from the limit for the lowest theta that still fits (fit is monotone in practice; verify on a fine grid)
    th = base['theta_lim']; best = th
    for _ in range(4000):
        th -= 0.01
        if th <= 0 or not fit(th): break
        best = th
    l, h = best-0.01, best
    for _ in range(40):
        m = 0.5*(l+h)
        if m > 0 and fit(m): h = m
        else: l = m
    return h

def land_headroom_um(a, b, alpha_deg, R, C, T, g, beta, ell, env=ENV, mgn=0.0):
    """how much the land can grow (micrometres) before the thick-panel limit falls to the angle at which the pack just fits (zero stowing margin)."""
    base = base_design(a, b, alpha_deg, T, g, ell, 0.0, beta)
    if base is None: return None
    thf = fit_angle(base, R, C, env, mgn)
    if thf is None: return None
    al = math.radians(alpha_deg)
    lo, hi = ell, ell+2.0
    for _ in range(60):
        m = 0.5*(lo+hi); lim = theta_limit2(al, T, g, beta, a, b, m)
        if lim is not None and lim >= thf: lo = m
        else: hi = m
    return (lo-ell)*1000.0
