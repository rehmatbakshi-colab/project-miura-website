"""PROJECT MIURA data library (R1' baseline).  Geometry, thick-panel limit, power with shading, projected area, drag, mass.
Convention (same as the project): vertex (i, j), i = 0..C along x (spacing s), j = 0..R along y;
x = i*s, y = j*u + t*(i mod 2), z = v*(j mod 2).  Facets: C columns (x) by R rows (y).  Cell side faces +z."""
import os, sys, math, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import corr_model as M, corr_thick as CT
from matplotlib.path import Path
from shapely.geometry import Polygon
from shapely.ops import unary_union
from scipy.spatial import ConvexHull

G0, ETA = 1361.0, 0.28
R1P = dict(name="R1'", a=25.0, b=30.0, alpha_deg=56.0, R=4, C=8, T=1.0, g=0.5, beta=70.0, ell=0.10)

def cell(th_deg, a, b, al):
    th = math.radians(th_deg); u = b*math.cos(th); v = b*math.sin(th); t = a*math.cos(al)/math.cos(th)
    s = a*math.sqrt(max(0.0, 1-(math.cos(al)/math.cos(th))**2)); return u, v, t, s

def verts(th_deg, a=25.0, b=30.0, al=math.radians(56), R=4, C=8):
    u, v, t, s = cell(th_deg, a, b, al); P = np.zeros((C+1, R+1, 3))
    for i in range(C+1):
        for j in range(R+1): P[i, j] = (i*s, j*u + t*(i % 2), v*(j % 2))
    return P

def facet_list(th_deg, **kw):
    P = verts(th_deg, **kw); C, R = P.shape[0]-1, P.shape[1]-1; out = []
    for i in range(C):
        for j in range(R):
            q = np.array([P[i, j], P[i+1, j], P[i+1, j+1], P[i, j+1]])
            n = np.cross(q[1]-q[0], q[3]-q[0]); A = np.linalg.norm(n); n = n/A
            if n[2] < 0: n = -n
            out.append((q, n, A))
    return out

def extents(th_deg, a=25.0, b=30.0, al=math.radians(56), R=4, C=8):
    u, v, t, s = cell(th_deg, a, b, al); return C*s, R*u+t, v

# ---------------- thick-panel 3-D scan (R x C generalisation of corr_thick3d) -------------
import corr_thick3d as T3
def prisms_rc(th, T, g, beta, ell, a, b, al, R, C):
    P = verts(th, a, b, al, R, C); out = []
    for i in range(C):
        for j in range(R):
            q = np.array([P[i, j], P[i+1, j], P[i+1, j+1], P[i, j+1]])
            n = np.cross(q[1]-q[0], q[3]-q[0]); n /= np.linalg.norm(n); n = n if n[2] > 0 else -n
            f1 = q[1]-q[0]; f1 /= np.linalg.norm(f1); f2 = np.cross(n, f1)
            pl = Polygon([((p-q[0])@f1, (p-q[0])@f2) for p in q])
            top = pl.buffer(-g/2, join_style=2, mitre_limit=20); back = pl.buffer(-(g/2+(T-ell)*math.tan(math.radians(beta))), join_style=2, mitre_limit=20)
            if back.is_empty or back.area < 1e-6: return None
            tp = np.array(top.exterior.coords)[:-1]; bp = np.array(back.exterior.coords)[:-1]
            T3_ = np.array([q[0]+x*f1+y*f2 for x, y in tp]); B3 = np.array([q[0]+x*f1+y*f2 - T*n for x, y in bp])
            L3 = np.array([q[0]+x*f1+y*f2 - ell*n for x, y in tp]) if ell > 0 else np.zeros((0, 3))
            out.append(np.vstack([T3_, L3, B3]))
    return out
def min_sep_rc(th, **kw):
    Ps = prisms_rc(th, **kw)
    if Ps is None: return None
    info = [T3.hull_info(V) for V in Ps]; lo = [V.min(0) for V in Ps]; hi = [V.max(0) for V in Ps]; worst = (1e9, None)
    for p in range(len(Ps)):
        for q in range(p+1, len(Ps)):
            if np.any(lo[p] > hi[q]+1.0) or np.any(lo[q] > hi[p]+1.0): continue
            s_ = T3.separation(Ps[p], Ps[q], info[p][0], info[p][1], info[q][0], info[q][1])
            if s_ < worst[0]: worst = (s_, (p, q))
    return worst
def scan_rc(lo, hi, step, **kw):
    for th in np.arange(lo, hi+1e-9, step):
        r = min_sep_rc(th, **kw)
        if r is None: return None
        if r[0] < -1e-4: return round(float(th), 3)
    return None

# ---------------- power with shading (z-buffer, as the audit) -------------
def lit_area(F, s, px=0.4):
    s = np.asarray(s, float); s = s/np.linalg.norm(s)
    h = np.array([1., 0, 0]) if abs(s[0]) < 0.9 else np.array([0, 1., 0])
    e1 = np.cross(s, h); e1 /= np.linalg.norm(e1); e2 = np.cross(s, e1)
    allp = np.vstack([q for q, _, _ in F]); U = allp@e1; W = allp@e2
    u0, w0 = U.min()-1, W.min()-1; nu = int((U.max()+1-u0)/px)+1; nw = int((W.max()+1-w0)/px)+1
    zbuf = np.full((nu, nw), -1e18); idb = np.full((nu, nw), -1, int); unsh = 0.0
    for k, (q, n, A) in enumerate(F):
        ns = n@s
        if abs(ns) < 1e-9: continue
        if ns > 0: unsh += A*ns
        pu = q@e1; pw = q@e2
        i0 = max(0, int((pu.min()-u0)/px)-1); i1 = min(nu, int((pu.max()-u0)/px)+2); j0 = max(0, int((pw.min()-w0)/px)-1); j1 = min(nw, int((pw.max()-w0)/px)+2)
        ii, jj = np.meshgrid(np.arange(i0, i1), np.arange(j0, j1), indexing='ij')
        cu = u0+(ii+0.5)*px; cw = w0+(jj+0.5)*px
        inside = Path(np.c_[pu, pw]).contains_points(np.c_[cu.ravel(), cw.ravel()]).reshape(ii.shape)
        c = n@q[0]; d = (c-(n@e1)*cu-(n@e2)*cw)/ns
        sub = zbuf[i0:i1, j0:j1]; better = inside & (d > sub); sub[better] = d[better]; idb[i0:i1, j0:j1][better] = k
    lit_ids = [k for k, (q, n, A) in enumerate(F) if n@s > 1e-9]
    vis = np.isin(idb, lit_ids).sum()*px*px
    return unsh, vis
def fib_hemi(n):
    i = np.arange(n)+0.5; z = 1-i/n; phi = np.pi*(1+5**0.5)*i; r = np.sqrt(1-z*z)
    return np.c_[np.cos(phi)*r, np.sin(phi)*r, z]
def fib_sphere(n):
    i = np.arange(n)+0.5; phi = np.arccos(1-2*i/n); th = np.pi*(1+5**0.5)*i
    return np.c_[np.cos(th)*np.sin(phi), np.sin(th)*np.sin(phi), np.cos(phi)]

# ---------------- projected area / drag -------------
BODY = np.array([100., 100., 340.5])
def box_poly(d, e1, e2, c=(0, 0, 0)):
    xs = np.array([[c[0]+sx*BODY[0]/2, c[1]+sy*BODY[1]/2, c[2]+sz*BODY[2]/2] for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)])
    p = np.c_[xs@e1, xs@e2]; return Polygon(p[ConvexHull(p).vertices])
def wing_quads(th, a=25.0, b=30.0, al=math.radians(56), R=4, C=8):
    """wing root on the +X face (x = 50), centred along the satellite length, as in the project's drag model"""
    P = verts(th, a, b, al, R, C); u, v, t, s = cell(th, a, b, al); Lw = R*u+t
    Pb = np.stack([50+P[..., 0], P[..., 2]-v/2, P[..., 1]-Lw/2], -1)
    return [np.array([Pb[i, j], Pb[i+1, j], Pb[i+1, j+1], Pb[i, j+1]]) for i in range(C) for j in range(R)]
def area_dir(Q, d, with_body=True):
    d = np.asarray(d, float); d = d/np.linalg.norm(d); h = np.array([1., 0, 0]) if abs(d[0]) < 0.9 else np.array([0, 1., 0])
    e1 = np.cross(d, h); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1); polys = []
    for q in Q:
        pg = Polygon(np.c_[q@e1, q@e2])
        if pg.area > 1e-9: polys.append(pg.buffer(0))
    if with_body: polys.append(box_poly(d, e1, e2))
    return unary_union(polys).area
def tumble(Q, n=300, with_body=True):
    return float(np.mean([area_dir(Q, d, with_body) for d in fib_sphere(n)]))*1e-6
