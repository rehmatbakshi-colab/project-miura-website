# Independent 3D collision scan (separating-axis test on the bevelled prisms) + closed-form limit. Standalone.
import numpy as np, math, json, itertools, sys
from scipy.spatial import ConvexHull
from shapely.geometry import Polygon
a, b, al = 60.0, 20.0, math.radians(56.0); N = 8
def verts(th, a=a, b=b, al=al, N=N):
    th = math.radians(th); u = b*math.cos(th); v = b*math.sin(th); t = a*math.cos(al)/math.cos(th)
    s = a*math.sqrt(max(0.0, 1-(math.cos(al)/math.cos(th))**2))
    P = np.zeros((N+1, N+1, 3))
    for i in range(N+1):
        for j in range(N+1): P[i, j] = (i*s, j*u + t*(i % 2), v*(j % 2))
    return P
def prisms(th, T=2.0, g=0.5, beta=60.0, a=a, b=b, al=al, N=N, ell=0.0):
    P = verts(th, a, b, al, N); out = []
    for i in range(N):
        for j in range(N):
            q = np.array([P[i, j], P[i+1, j], P[i+1, j+1], P[i, j+1]])
            n = np.cross(q[1]-q[0], q[3]-q[0]); n /= np.linalg.norm(n); n = n if n[2] > 0 else -n
            f1 = (q[1]-q[0]); f1 /= np.linalg.norm(f1); f2 = np.cross(n, f1)
            pl = Polygon([((p-q[0])@f1, (p-q[0])@f2) for p in q])
            top = pl.buffer(-g/2, join_style=2, mitre_limit=20); back = pl.buffer(-(g/2+(T-ell)*math.tan(math.radians(beta))), join_style=2, mitre_limit=20)
            if back.is_empty or back.area < 1e-6: return None
            tp = np.array(top.exterior.coords)[:-1]; bp = np.array(back.exterior.coords)[:-1]
            T3 = np.array([q[0]+x*f1+y*f2 for x, y in tp]); B3 = np.array([q[0]+x*f1+y*f2 - T*n for x, y in bp])
            L3 = np.array([q[0]+x*f1+y*f2 - ell*n for x, y in tp]) if ell > 0 else np.zeros((0, 3))
            out.append(np.vstack([T3, L3, B3]))
    return out
def hull_info(V):
    H = ConvexHull(V); normals = []; 
    for eq in H.equations:
        nn = eq[:3]
        if not any(np.allclose(nn, m, atol=1e-6) for m in normals): normals.append(nn)
    edges = set()
    for s in H.simplices:
        for k in range(3):
            i, j = sorted((s[k], s[(k+1) % 3])); edges.add((i, j))
    dirs = []
    for i, j in edges:
        d = V[j]-V[i]; d /= np.linalg.norm(d)
        if d[np.argmax(abs(d))] < 0: d = -d
        if not any(np.allclose(d, m, atol=1e-6) for m in dirs): dirs.append(d)
    return np.array(normals), np.array(dirs)
def separation(A, B, na, da, nb, db):
    """largest separation over SAT axes (positive: a gap of that size; negative: penetration depth is -value)."""
    axes = [*na, *nb]
    for x in da:
        for y in db:
            c = np.cross(x, y); L = np.linalg.norm(c)
            if L > 1e-6: axes.append(c/L)
    ax = np.array(axes); pa = A@ax.T; pb = B@ax.T
    sep = np.maximum(pb.min(0)-pa.max(0), pa.min(0)-pb.max(0))
    return sep.max()
def min_sep(th, **kw):
    Ps = prisms(th, **kw)
    if Ps is None: return None
    info = [hull_info(V) for V in Ps]; lo = [V.min(0) for V in Ps]; hi = [V.max(0) for V in Ps]
    worst = (1e9, None)
    for p in range(len(Ps)):
        for q in range(p+1, len(Ps)):
            if np.any(lo[p] > hi[q]+1.0) or np.any(lo[q] > hi[p]+1.0): continue
            s = separation(Ps[p], Ps[q], info[p][0], info[p][1], info[q][0], info[q][1])
            if s < worst[0]: worst = (s, (p, q))
    return worst
def closed_form_old(T=2.0, g=0.5, beta=60.0, al_=al):
    xb = g/2 + T*math.tan(math.radians(beta)); rho = math.pi - 2*math.atan(T/xb)
    z = math.degrees(math.asin(math.sin(al_)*math.sin(rho/2)))                 # zigzag (rho_a) crease
    s_ = math.degrees(math.atan(math.tan(al_)*math.sin(rho/2)))                # straight (rho_b) crease
    return z, s_
def scan(lo, hi, step, **kw):
    first = None
    for th in np.arange(lo, hi+1e-9, step):
        r = min_sep(th, **kw)
        if r is None: return 'infeasible'
        if r[0] < -1e-4 and first is None: first = (round(float(th), 3), r)
        if first: break
    return first

import corr_thick as C
def closed_form(T=2.0, g=0.5, beta=60.0, ell=0.0, al_=al):
    th, z, s_, rho = C.theta_limit(T, g, beta, ell, al_); return z, s_
def scan(lo, hi, step, **kw):
    first = None
    for th in np.arange(lo, hi+1e-9, step):
        r = min_sep(th, **kw)
        if r is None: return 'infeasible'
        if r[0] < -1e-4 and first is None: first = (round(float(th), 3), r)
        if first: break
    return first
if __name__ == '__main__':
    ell = float(sys.argv[1]); kw = dict(T=2.0, g=0.5, beta=60.0, ell=ell)
    z, s_ = closed_form(**kw); cf = min(z, s_)
    f = scan(cf-2.0, cf+2.0, 0.25, **kw)
    if f and f != 'infeasible': f = scan(f[0]-0.25, f[0]+0.01, 0.01, **kw)
    res = dict(ell=ell, closed_form=cf, scan_first_penetration=(None if not f or f == 'infeasible' else f[0]))
    print(res); json.dump(res, open(f'corr_thick3d_ell{ell}.json', 'w'))
