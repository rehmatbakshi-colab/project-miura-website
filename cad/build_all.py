"""Build CAD assemblies, exports and verification records for the named designs.
Usage:  python3 build_all.py [design ...]      designs: R1p (baseline), R2 (selected, candidate B), RA, RC, R0 (reference, does not fit the envelope)
Reads parameters from ../data-pipeline/out/v2_candidates.json (written by v2_select.py) or, if that is absent, from ../public/data/site_designs.json.  Writes step/, stl/, glb/, verification/, ../public/models/, ../tests/fixtures/."""
import os, sys, json, math, time
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', 'data-pipeline'))
import numpy as np, cadquery as cq, trimesh
import miura_cad as MC
import corr_model as M

NAMES = {"R1p": "R1'", "R2": 'B', "RA": 'A', "RC": 'C', "R0": 'R0'}
FULL_STATES = {"R1p", "R2"}
STATES = [('stowed', 1.0), ('partial', 2/3), ('intermediate', 1/3), ('deployed', 0.0)]
ENV = (100.0, 100.0, 30.0)
for d in ('step', 'stl', 'glb', 'verification', '../public/models', '../tests/fixtures'): os.makedirs(d, exist_ok=True)

def cands():
    """Parameters come from the candidate file of the design search when it exists, otherwise from the committed site_designs.json (same values)."""
    f = '../data-pipeline/out/v2_candidates.json'
    if os.path.exists(f): return {c['name']: c for c in json.load(open(f))['candidates']}
    return {d['candidate']: dict(d, name=d['candidate']) for d in json.load(open('../public/data/site_designs.json'))['designs']}

def params(c):
    return dict(name=c['name'], a=c['a'], b=c['b'], alpha=c['alpha'], R=int(c['R']), C=int(c['C']), T=c['T'], g=c['g'], beta=c['beta'], ell=c['ell'],
                theta_stow=c['theta_stow'], theta_lim=c['theta_lim'])

def mesh_of(shape, tol=0.01, ang=0.1):
    v, t = shape.tessellate(tol, ang); return np.array([[p.x, p.y, p.z] for p in v]), np.array(t)

def to_glb(parts, path):
    """parts: list of (name, shape, rgba) -> one GLB scene (one node per part)"""
    sc = trimesh.Scene()
    for nm, shp, col in parts:
        V, F = mesh_of(shp); m = trimesh.Trimesh(vertices=V, faces=F, process=False); m.visual.face_colors = np.tile(np.array(col, np.uint8), (len(F), 1)); sc.add_geometry(m, node_name=nm, geom_name=nm)
    sc.export(path)

def state_build(p, th, anchor=True):
    o = MC.build(p, th); sh = [f['shape'] for f in o['facets'].values()]
    bb = MC.bbox_of(sh); tx, ty, tz = -(bb[0]+bb[3])/2, -(bb[1]+bb[4])/2, -bb[2]
    mv = cq.Location(cq.Vector(tx, ty, tz)); o['offset'] = (tx, ty, tz); o['bbox_raw'] = bb
    for f in o['facets'].values(): f['shape'] = f['shape'].moved(mv)
    for k in list(o['pins']): o['pins'][k] = o['pins'][k].moved(mv)
    return o

def support_parts(env=ENV):
    plate = cq.Workplane('XY').box(100, 100, 2.0, centered=(True, True, False)).translate((0, 0, -2.0)).faces('>Z').workplane().rarray(80, 80, 2, 2).hole(3.2).val()
    envbox = cq.Workplane('XY').box(env[0], env[1], env[2], centered=(True, True, False)).val()
    body = cq.Workplane('XY').box(100, 100, 340.5, centered=(True, True, False)).translate((0, 0, -2.0-340.5)).val()
    return plate, envbox, body

def run(key):
    t0 = time.time(); C = cands(); c = C[NAMES[key]]; p = params(c); p['name'] = key
    states = STATES if key in FULL_STATES else [STATES[0], STATES[-1]]
    plate, envbox, body = support_parts()
    ver = dict(design=key, source_candidate=c['name'], role=c['role'], params={k: p[k] for k in ('a', 'b', 'alpha', 'R', 'C', 'T', 'g', 'beta', 'ell')}, theta_stow=p['theta_stow'], theta_lim=p['theta_lim'], states={})
    poses = dict(design=key, thetas=[], facets={})
    # per-facet volume and top-face area from the unplaced solids of the stowed build
    o0 = MC.build(p, p['theta_stow'], with_pins=False); keys = {}
    for (i, j), f in o0['facets'].items(): keys.setdefault(f['key'], []).append((i, j))
    types = []; type_of = {}
    for n_, (k, members) in enumerate(keys.items()):
        fr0 = o0['facets'][members[0]]['frame']; poly = fr0['poly']; solid = MC.facet_solid(poly, p['T'], p['g'], p['beta'], p['ell'])
        top = cq.Workplane(obj=solid).faces('>Z').val(); types.append(dict(id=n_, poly=[list(map(float, q)) for q in poly], volume=solid.Volume(), top_area=top.Area(), count=len(members)))
        for m in members: type_of[m] = n_
        V, F = mesh_of(solid); mm = trimesh.Trimesh(vertices=V, faces=F, process=False); trimesh.Scene([mm]).export(f"../public/models/{key}_facet_t{n_}.glb"); types[-1]['glb'] = f"{key}_facet_t{n_}.glb"
    vol_cad = sum(t['volume']*t['count'] for t in types); topA_cad = sum(t['top_area']*t['count'] for t in types)
    al = math.radians(p['alpha']); sa = math.sin(al); R, Cn = p['R'], p['C']
    A_pattern = R*Cn*p['a']*p['b']*sa; A_top_an = R*Cn*(p['b']*sa-p['g'])*(p['a']*sa-p['g'])/sa
    vol_an = R*Cn*M.facet_volume(p['a'], p['b'], al, p['T'], p['g'], p['beta'], p['ell'])
    ver['cad_vs_python'] = dict(facets_cad=sum(t['count'] for t in types), facets_expected=R*Cn, shape_types=len(types), volume_cad_mm3=vol_cad, volume_python_mm3=vol_an, volume_diff_pct=100*(vol_cad/vol_an-1),
                                top_area_cad_mm2=topA_cad, top_area_python_mm2=A_top_an, top_area_diff_pct=100*(topA_cad/A_top_an-1), pattern_area_mm2=A_pattern,
                                panel_mass_Al_g=vol_cad*MC.AL_DENSITY, density_g_per_mm3=MC.AL_DENSITY, hinge_pins=len(MC.crease_edges(p)))
    for st, frac in states:
        th = p['theta_stow']*frac; o = state_build(p, th); sh = [f['shape'] for f in o['facets'].values()]
        bb = MC.bbox_of(sh); ext = (bb[3]-bb[0], bb[4]-bb[1], bb[5]-bb[2]); u, v, t, s = MC.cellvals(p, th)
        entry = dict(theta=th, kinematic_extent=dict(W=Cn*s, L=R*u+t, H=v+p['T']), solid_bbox=dict(W=ext[0], L=ext[1], H=ext[2]))
        entry['fits_100x100x30_solid_bbox'] = bool(ext[0] <= ENV[0] and ext[1] <= ENV[1] and ext[2] <= ENV[2])
        if key != 'R0' or st == 'stowed':
            vol, npairs, worst = MC.interference(o['facets']); entry['interference'] = dict(max_common_volume_mm3=vol, pairs_tested=npairs, worst_pair=[list(map(int, w)) for w in worst] if worst else None)
        # assembly
        assy = cq.Assembly(name=f"{key}_{st}")
        for (i, j), f in o['facets'].items(): assy.add(f['shape'], name=f"panel_r{j}_c{i}", color=cq.Color(0.55, 0.68, 0.80, 1))
        for k_, shp in o['pins'].items(): assy.add(shp, name=f"hinge_{k_[0]}_{k_[1][0]}_{k_[1][1]}_{k_[2][0]}_{k_[2][1]}", color=cq.Color(0.94, 0.71, 0.35, 1))
        assy.add(plate, name='ref_mounting_plate', color=cq.Color(0.25, 0.30, 0.38, 1)); assy.add(envbox, name='ref_stowed_envelope_100x100x30', color=cq.Color(0.21, 0.77, 0.91, 0.15)); assy.add(body, name='ref_cubesat_body_100x100x340.5', color=cq.Color(0.3, 0.3, 0.3, 0.4))
        assy.save(f"step/{key}_{st}.step")
        comp = cq.Compound.makeCompound(sh+list(o['pins'].values())); comp.exportStl(f"stl/{key}_{st}.stl", 0.01, 0.1)
        to_glb([(f"panel_r{j}_c{i}", f['shape'], (140, 173, 204, 255)) for (i, j), f in o['facets'].items()]+[(f"hinge_{k[0]}_{k[1][0]}_{k[1][1]}", s_, (240, 180, 90, 255)) for k, s_ in o['pins'].items()]+[('ref_mounting_plate', plate, (64, 77, 97, 255))], f"glb/{key}_{st}.glb")
        ver['states'][st] = entry; print(key, st, round(th, 3), {k: (round(v_, 3) if isinstance(v_, float) else v_) for k, v_ in entry['solid_bbox'].items()}, entry.get('interference', {}).get('max_common_volume_mm3'), round(time.time()-t0), 's', flush=True)
    # interference just inside and just beyond the thick-panel limit (stowed model): demonstrates that the limit is where contact starts
    chk = {}
    for lab, dth in (('limit_minus_0p05', -0.05), ('limit_plus_0p30', 0.30)):
        o = MC.build(p, p['theta_lim']+dth, with_pins=False); vol, npairs, worst = MC.interference(o['facets']); chk[lab] = dict(theta=p['theta_lim']+dth, max_common_volume_mm3=vol, pairs_tested=npairs)
    ver['limit_check'] = chk; print(key, 'limit check', chk, flush=True)
    # pose fixtures for the browser kinematics test and the viewer design file
    thetas = [0.0, p['theta_stow']/3, 2*p['theta_stow']/3, p['theta_stow']]; poses['thetas'] = thetas; P_list = {}
    for th in thetas:
        P = MC.verts(p, th); poses['facets'][f"{th:.6f}"] = {f"{i},{j}": MC.matrix4(MC.facet_frame(P, i, j)).T.flatten().tolist() for i in range(Cn) for j in range(R)}
        poses.setdefault('verts', {})[f"{th:.6f}"] = P.reshape(-1, 3).tolist()
    json.dump(poses, open(f"../tests/fixtures/poses_{key}.json", 'w'))
    design = dict(name=key, role=c['role'], params=ver['params'], theta_stow=p['theta_stow'], theta_lim=p['theta_lim'], alpha_zero_thickness=p['alpha'],
                  types=[dict(id=t['id'], glb=t['glb'], poly=t['poly']) for t in types], facets=[dict(i=i, j=j, t=type_of[(i, j)]) for i in range(Cn) for j in range(R)],
                  hinges=[dict(kind=k, v0=list(v0), v1=list(v1)) for k, v0, v1 in MC.crease_edges(p)], pin_radius=0.6*p['g']/2, pin_end_gap=p['g']/2+0.4,
                  cad=ver['cad_vs_python'], states={k: dict(theta=v_['theta'], solid_bbox=v_['solid_bbox']) for k, v_ in ver['states'].items()})
    json.dump(design, open(f"../public/models/{key}.json", 'w'), indent=1)
    ver['elapsed_s'] = time.time()-t0; json.dump(ver, open(f"verification/{key}.json", 'w'), indent=1); print(key, 'done', round(time.time()-t0), 's', flush=True)

if __name__ == '__main__':
    for k in (sys.argv[1:] or ['R1p', 'R2']): run(k)
