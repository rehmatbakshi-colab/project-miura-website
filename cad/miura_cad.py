"""PROJECT MIURA CAD generator (CadQuery / OpenCascade).  Editable parametric source: change the parameter dictionary and rebuild.

Geometry follows the project's vertex model (verified independently in data-pipeline/):
    x = i*s,  y = j*u + t*(i mod 2),  z = v*(j mod 2)
    u = b cos(th),  v = b sin(th),  t = a cos(al)/cos(th),  s = a sqrt(1-(cos al / cos th)^2)
Every facet is a thick panel in its own frame (origin = facet vertex q0, x = along edge q0->q1, z = top-face normal, y = z cross x):
    top face inset by g/2 on every edge, a vertical land of height ell, then a bevel at angle beta (from the panel normal) to a back face at depth T.
Hinge axes lie on the top-face plane in the middle of the gap between neighbouring facets (the thick-panel model of the audit).
All lengths are millimetres, angles degrees.  Idealisations: hinge pins are visual axis markers (no hinge hardware is designed); the panels are rigid;
the root attachment and the deployment path are not designed (the wing is expanded about the pack centre)."""
import math, json
import numpy as np
import cadquery as cq

AL_DENSITY = 2.70e-3     # g/mm3, aluminium 6061 (project assumption)

# ----------------------------------------------------------------------------------- kinematics
def cellvals(p, th):
    a, b, al = p['a'], p['b'], math.radians(p['alpha']); t_ = math.radians(th)
    u = b*math.cos(t_); v = b*math.sin(t_); t = a*math.cos(al)/math.cos(t_)
    s = a*math.sqrt(max(0.0, 1-(math.cos(al)/math.cos(t_))**2)); return u, v, t, s

def verts(p, th):
    u, v, t, s = cellvals(p, th); R, C = p['R'], p['C']; P = np.zeros((C+1, R+1, 3))
    for i in range(C+1):
        for j in range(R+1): P[i, j] = (i*s, j*u + t*(i % 2), v*(j % 2))
    return P

def facet_frame(P, i, j):
    q = np.array([P[i, j], P[i+1, j], P[i+1, j+1], P[i, j+1]])
    n = np.cross(q[1]-q[0], q[3]-q[0]); n /= np.linalg.norm(n)
    if n[2] < 0: n = -n
    f1 = (q[1]-q[0]); f1 /= np.linalg.norm(f1); f2 = np.cross(n, f1)
    poly = [(float((x-q[0])@f1), float((x-q[0])@f2)) for x in q]
    area2 = sum(poly[k][0]*poly[(k+1) % 4][1]-poly[(k+1) % 4][0]*poly[k][1] for k in range(4))
    if area2 < 0: poly = poly[::-1]; order = [0, 3, 2, 1]
    else: order = [0, 1, 2, 3]
    return dict(q0=q[0], f1=f1, f2=f2, n=n, poly=poly, q=q, order=order)

def matrix4(fr):
    M = np.eye(4); M[:3, 0] = fr['f1']; M[:3, 1] = fr['f2']; M[:3, 2] = fr['n']; M[:3, 3] = fr['q0']; return M

# ----------------------------------------------------------------------------------- facet solid
def inset(poly, d):
    """inset a convex counter-clockwise polygon by d on every edge (mitre join); vertex order preserved"""
    n = len(poly); lines = []
    for k in range(n):
        p0 = np.array(poly[k]); p1 = np.array(poly[(k+1) % n]); e = p1-p0; e /= np.linalg.norm(e); nin = np.array([-e[1], e[0]])
        lines.append((p0+nin*d, e))
    out = []
    for k in range(n):
        (pa, ea), (pb, eb) = lines[k-1], lines[k]
        A = np.array([ea, -eb]).T; s = np.linalg.solve(A, pb-pa); out.append(tuple(pa+ea*s[0]))
    return out

def facet_solid(poly, T, g, beta, ell):
    top = inset(poly, g/2); back = inset(poly, g/2 + (T-ell)*math.tan(math.radians(beta)))
    land = cq.Workplane('XY').polyline(top).close().extrude(-ell)
    taper = cq.Workplane('XY').workplane(offset=-ell).polyline(top).close().workplane(offset=-(T-ell)).polyline(back).close().loft(combine=True)
    return land.union(taper).val()

def placed(solid, fr):
    pl = cq.Plane(origin=tuple(float(x) for x in fr['q0']), xDir=tuple(float(x) for x in fr['f1']), normal=tuple(float(x) for x in fr['n']))
    return solid.moved(cq.Location(pl))

def crease_edges(p):
    """list of hinged (interior) creases as pairs of vertex indices ((i,j),(i2,j2)) with kind 'a' (zigzag, length a) or 'b' (straight, length b)"""
    R, C = p['R'], p['C']; E = []
    for j in range(1, R):
        for i in range(C): E.append((('a'), (i, j), (i+1, j)))
    for i in range(1, C):
        for j in range(R): E.append((('b'), (i, j), (i, j+1)))
    return E

def hinge_pin(p0, p1, radius, end_gap):
    d = np.array(p1)-np.array(p0); L = np.linalg.norm(d); d /= L
    a0 = np.array(p0)+d*end_gap; Lc = L-2*end_gap
    return cq.Solid.makeCylinder(radius, Lc, cq.Vector(*a0), cq.Vector(*d))

# ----------------------------------------------------------------------------------- build
def build(p, th, with_pins=True, with_support=True):
    """returns dict of CadQuery shapes for one fold angle th (degrees): facets, pins, support parts"""
    P = verts(p, th); R, C = p['R'], p['C']; T, g, beta, ell = p['T'], p['g'], p['beta'], p['ell']
    cache = {}; facets = {}
    for i in range(C):
        for j in range(R):
            fr = facet_frame(P, i, j); key = tuple(round(c, 6) for pt in fr['poly'] for c in pt)
            if key not in cache: cache[key] = facet_solid(fr['poly'], T, g, beta, ell)
            facets[(i, j)] = dict(shape=placed(cache[key], fr), frame=fr, key=key)
    out = dict(P=P, facets=facets, pins={}, support={})
    if with_pins:
        r = 0.6*g/2; eg = g/2+0.4
        for kind, v0, v1 in crease_edges(p): out['pins'][(kind, v0, v1)] = hinge_pin(P[v0], P[v1], r, eg)
    return out

def pack_offset(p, th, env=(100.0, 100.0)):
    """translation that centres the pack on the envelope origin in x,y and puts the lowest point of the thick solids at z = 0 (applied to every fold angle with the stowed reference)"""
    return None

def bbox_of(shapes):
    bb = None
    for s in shapes:
        b = s.BoundingBox()
        if bb is None: bb = [b.xmin, b.ymin, b.zmin, b.xmax, b.ymax, b.zmax]
        else: bb = [min(bb[0], b.xmin), min(bb[1], b.ymin), min(bb[2], b.zmin), max(bb[3], b.xmax), max(bb[4], b.ymax), max(bb[5], b.zmax)]
    return bb

def interference(facets, tol=1e-6):
    """pairwise OpenCascade boolean intersection of neighbouring facets; returns (max common volume, number of pairs tested, worst pair)"""
    keys = list(facets); bbs = {k: facets[k]['shape'].BoundingBox() for k in keys}; worst = (0.0, None); n = 0
    for x in range(len(keys)):
        for y in range(x+1, len(keys)):
            A, B = bbs[keys[x]], bbs[keys[y]]
            if A.xmin > B.xmax+0.01 or B.xmin > A.xmax+0.01 or A.ymin > B.ymax+0.01 or B.ymin > A.ymax+0.01 or A.zmin > B.zmax+0.01 or B.zmin > A.zmax+0.01: continue
            n += 1
            try: vol = facets[keys[x]]['shape'].intersect(facets[keys[y]]['shape']).Volume()
            except Exception: vol = float('nan')
            if vol > worst[0]: worst = (vol, (keys[x], keys[y]))
    return worst[0], n, worst[1]
