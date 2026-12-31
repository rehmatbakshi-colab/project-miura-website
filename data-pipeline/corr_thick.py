"""Rev B thick-panel model (correction workflow).  Standalone; new code.
Adds to the audit model: (1) a top-face edge land of height ell (E-30), (2) hinge hardware (knuckle) check (E-10),
(3) an explicit 2-D section collision test that reproduces the closed form and is used for both.
Conventions: section perpendicular to a mountain crease, hinge axis at the origin on the top-face plane (y = 0),
depth below the top face is negative y; panel A occupies x >= g/2 (top-face edge), mirror panel B occupies x <= -g/2.
Folding rotates A clockwise and B counter-clockwise by rho/2 each, so the back faces approach each other."""
import math, json
import numpy as np
from shapely.geometry import Polygon, Point
from shapely import affinity

AL0 = math.radians(56.0)

def profile(T=2.0, g=0.5, beta=60.0, ell=0.0, notch=0.0, width=12.0):
    """panel A section.  Top face from the edge x0 = g/2 + notch; vertical land of height ell; bevel to the back face."""
    x0 = g/2 + notch; tb = math.tan(math.radians(beta))
    xb = x0 + (T-ell)*tb
    pts = [(x0, 0.0), (x0+width, 0.0), (x0+width, -T), (xb, -T)]
    if ell > 1e-12: pts += [(x0, -ell)]
    return Polygon(pts)

def mirror(p): return affinity.scale(p, xfact=-1, yfact=1, origin=(0, 0))

def knuckle(T=2.0, scale=None):
    """knuckle block centred on the top-face crease: 3 x 2 mm for T = 2 mm (width 1.5 T, height T) -- scaling with T is an ASSUMPTION."""
    w = 1.5*T if scale is None else 3.0*scale; h = T if scale is None else 2.0*scale
    from shapely.geometry import box
    return box(-w/2, -h/2, w/2, h/2)

def rot(p, deg): return affinity.rotate(p, deg, origin=(0, 0))

def overlap_area(A, B): return A.intersection(B).area

def first_contact_rho(partA, partB, rho_max=179.9, step=0.05, tol=1e-9):
    """smallest fold angle rho (deg) at which the two sections overlap (A turned by -rho/2, B mirrored: B = +rho/2 about the origin)."""
    lo = 0.0
    r = 0.0
    while r <= rho_max:
        a = rot(partA, -r/2); b = rot(partB, +r/2)
        if overlap_area(a, b) > tol:
            # bisect between r-step and r
            l, h = max(0.0, r-step), r
            for _ in range(40):
                m = 0.5*(l+h)
                if overlap_area(rot(partA, -m/2), rot(partB, +m/2)) > tol: h = m
                else: l = m
            return h
        r += step
    return None

def rho_closed_form(T=2.0, g=0.5, beta=60.0, ell=0.0):
    """limit from the farthest-reaching profile vertex: rho = pi - 2 max atan(depth / x) over the land-bottom corner and the back corner"""
    x0 = g/2; tb = math.tan(math.radians(beta)); xb = x0 + (T-ell)*tb
    ang = [math.atan2(T, xb)]
    if ell > 1e-12: ang.append(math.atan2(ell, x0))
    return math.degrees(math.pi - 2*max(ang))

def theta_from_rho(rho_deg, al=AL0, crease='zigzag'):
    """theta (inclination of the straight creases, project convention) at which the given crease reaches fold angle rho (half-angle rho/2)"""
    h = math.radians(rho_deg)/2
    if crease == 'zigzag': return math.degrees(math.asin(math.sin(al)*math.sin(h)))
    return math.degrees(math.atan(math.tan(al)*math.sin(h)))

def theta_limit(T=2.0, g=0.5, beta=60.0, ell=0.0, al=AL0, rho_hw=None):
    rho = rho_closed_form(T, g, beta, ell)
    if rho_hw is not None: rho = min(rho, rho_hw)
    z, s = theta_from_rho(rho, al, 'zigzag'), theta_from_rho(rho, al, 'straight')
    return min(z, s), z, s, rho

def hardware_rho(T=2.0, g=0.5, beta=60.0, ell=0.0, cut=1.5, kscale=None, **kw):
    """fold angle at which knuckle of A touches panel B (B cut back by `cut` where A's knuckle sits)"""
    A = knuckle(T, kscale)
    B = mirror(profile(T, g, beta, ell, notch=cut))
    return first_contact_rho(A, B, **kw)

if __name__ == '__main__':
    # --- verification of the 2-D section test against the closed form (panel only)
    rows = []
    for T, g, beta, ell in [(2, .5, 60, 0), (2, .5, 45, 0), (2, .5, 70, 0), (3, .5, 60, 0), (1, .5, 75, 0), (2, .5, 60, .1), (2, .5, 60, .2), (1, .5, 75, .2), (2, 1.0, 60, .2)]:
        sec = first_contact_rho(profile(T, g, beta, ell), mirror(profile(T, g, beta, ell)))
        cf = rho_closed_form(T, g, beta, ell)
        rows.append(dict(T=T, g=g, beta=beta, ell=ell, rho_section=sec, rho_closed=cf, diff=sec-cf if sec else None,
                         theta_cf=theta_limit(T, g, beta, ell)[0]))
        print(rows[-1])
    json.dump(rows, open('corr_thick_selfcheck.json', 'w'), indent=1)
