"""Rev B design-evaluation model: corrected thick limit (land + hardware), cell packing fraction, mass with cells, realistic power.
Every constant that is a placeholder is named in PLACEHOLDERS and is written to the results files."""
import math
import corr_thick as C
G0, ETA = 1361.0, 0.28
PLACEHOLDERS = dict(
    land_ell_mm=0.10,            # top-edge land: smallest value assumed machinable; REAL value must come from the manufacturer
    gap_mm=0.50, bevel_beta_deg=60.0,
    knuckle_w_over_T=1.5, knuckle_h_over_T=1.0,       # 3 x 2 mm at T = 2 mm, scaled with T (assumption)
    knuckle_clearance_mm=0.20,
    cell_margin_mm=2.25, wiring_factor=0.97,
    cell_cover_adhesive_g_per_mm2=7.07e-4,            # 45 g per 63,670 mm2: typical, UNVERIFIED
    wiring_g_per_mm2=2.36e-4,                         # 15 g per 63,670 mm2: typical, UNVERIFIED
    stow_margin_deg=0.5,
    allowances_g=55.0, crease_g_per_mm=0.0205, rho_al=2.70e-3)

def knuckle_radius(T): return T*math.hypot(PLACEHOLDERS['knuckle_w_over_T']/2, PLACEHOLDERS['knuckle_h_over_T']/2)
def notch_cutback(T, g):  # cutback beyond the gap edge so that the notch edge lies outside the knuckle sweep radius + clearance
    return max(0.0, knuckle_radius(T) + PLACEHOLDERS['knuckle_clearance_mm'] - g/2)

def theta_limit(al, T, g, beta, a, b, ell, wmin_back=3.0):
    w1 = b*math.sin(al)
    xb = g/2 + (T-ell)*math.tan(math.radians(beta))
    if xb > (w1 - wmin_back)/2: return None
    if w1 - 2*(g/2+notch_cutback(T, g)) < wmin_back: return None
    return C.theta_limit(T, g, beta, ell, al)[0]

def pack(a, b, al, R, Cc, th):
    t_ = math.radians(th); u = b*math.cos(t_); v = b*math.sin(t_); t = a*math.cos(al)/math.cos(t_)
    s = a*math.sqrt(max(0.0, 1-(math.cos(al)/math.cos(t_))**2)); return Cc*s, R*u+t, v

def facet_volume(a, b, al, T, g, beta, ell):
    ha, hb = b*math.sin(al), a*math.sin(al); tb = math.tan(math.radians(beta)); n = 40
    def f(z):
        d = g/2 + max(0.0, z-ell)*tb
        return max(0.0, (ha-2*d)*(hb-2*d)/math.sin(al))
    zs = [T*k/n for k in range(n+1)]
    return sum((f(zs[k])+f(zs[k+1]))/2 for k in range(n))*T/n

def inset_fraction(a, b, al, m):
    ha, hb = b*math.sin(al), a*math.sin(al)
    if ha <= 2*m or hb <= 2*m: return 0.0
    return (ha-2*m)*(hb-2*m)/math.sin(al)/(a*b*math.sin(al))

def mass_parts(a, b, al, R, Cc, T, g, beta, ell, rho=None):
    P = PLACEHOLDERS; rho = rho or P['rho_al']
    A = R*Cc*a*b*math.sin(al); crease = R*(Cc-1)*b + Cc*(R-1)*a
    bare = R*Cc*facet_volume(a, b, al, T, g, beta, ell)*rho + crease*P['crease_g_per_mm'] + P['allowances_g']
    cells = A*P['cell_cover_adhesive_g_per_mm2']; wiring = A*P['wiring_g_per_mm2']
    return dict(bare=bare, cells=cells, wiring=wiring, total=bare+cells+wiring, area=A, crease=crease)

def design(a, b, al_deg, R, Cc, T, g=0.5, beta=None, ell=None, margin=None):
    P = PLACEHOLDERS; ell = P['land_ell_mm'] if ell is None else ell; margin = P['stow_margin_deg'] if margin is None else margin
    al = math.radians(al_deg); best = None
    for be in ([beta] if beta else (45, 55, 60, 65, 70, 75)):
        lim = theta_limit(al, T, g, be, a, b, ell)
        if lim is not None and (best is None or lim > best[0]): best = (lim, be)
    if best is None: return None
    th = best[0]-margin
    if th <= 0 or th > al_deg: return None
    W, L, H = pack(a, b, al, R, Cc, th); H += T          # hardware allowance scales with T: knuckle height T (T/2 above each face)
    m = mass_parts(a, b, al, R, Cc, T, g, best[1], ell)
    f = inset_fraction(a, b, al, P['cell_margin_mm']); Pi = m['area']*1e-6*G0*ETA
    return dict(a=a, b=b, alpha=al_deg, R=R, C=Cc, T=T, g=g, beta=best[1], ell=ell, theta_lim=best[0], theta=th, W=W, L=L, H=H,
                area=m['area'], frac=f, P_ideal=Pi, P_real=Pi*f*P['wiring_factor'], mass_bare=m['bare'], mass_total=m['total'], vol_cm3=W*L*H/1e3)

def fits(dims, env): return all(x <= y for x, y in zip(sorted(dims), sorted(env)))
