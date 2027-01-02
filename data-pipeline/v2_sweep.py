"""PROJECT MIURA 2.0 design-space sweep.  Output: out/v2_sweep.json, out/v2_pareto.json, out/v2_relax.json.
Method: full-factorial grid over a, b, alpha, T (and every integer R, C that can fit), thick-panel limit from the Rev B closed form,
pack evaluated at (limit - 0.5 deg), constraints applied afterwards so that every constraint set is reproducible from the same table."""
import os, sys, math, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE); os.makedirs('out', exist_ok=True)
import numpy as np
import v2_lib as V

GRID = dict(alpha=[45, 50, 53, 56, 58, 60, 62, 64, 66, 68, 70, 75, 80, 85], a=[8, 10, 12, 14, 16, 18, 20, 22.5, 25, 27.5, 30, 35, 40, 50], b=[8, 10, 12, 14, 16, 18, 20, 22.5, 25, 27.5, 30, 32.5, 35, 40], T=[0.5, 0.8, 1.0, 1.5, 2.0])
RMAX = 60
XCOMP_MIN = 0.30     # Miura regime: the pack must be at least 30% narrower along x than the flat sheet; near-90 deg sector angles degenerate into a one-way accordion fold

def enumerate_all(g=0.5, ell=0.10, env=V.ENV, grid=GRID, margin=V.STOW_MARGIN_DEG, rmin=2):
    cols = {k: [] for k in ('a', 'b', 'alpha', 'T', 'g', 'beta', 'theta_lim', 'theta_stow', 'frac', 'R', 'C', 'W', 'L', 'H', 'A', 'A_top', 'A_active', 'mass', 'crease', 'facets', 'xcomp')}
    n_base = n_ok = 0
    for al in grid['alpha']:
        for T in grid['T']:
            for a in grid['a']:
                for b in grid['b']:
                    n_base += 1
                    base = V.base_design(a, b, al, T, g, ell, margin)
                    if base is None: continue
                    if base['v']+T > env['H']: continue
                    cmax = min(RMAX, int(env['W']//base['s'])) if base['s'] > 0 else 0
                    rmax = min(RMAX, int((env['L']-base['t'])//base['u'])) if base['u'] > 0 else 0
                    if cmax < rmin or rmax < rmin: continue
                    n_ok += 1
                    r = V.rows_for(base, range(rmin, rmax+1), range(rmin, cmax+1), env)
                    m = r['fits']
                    if not m.any(): continue
                    for k in ('R', 'C', 'W', 'L', 'H', 'A', 'A_top', 'A_active', 'mass', 'crease', 'facets', 'xcomp'): cols[k].append(r[k][m])
                    n = int(m.sum())
                    for k in ('a', 'b', 'alpha', 'T', 'g', 'beta', 'theta_lim', 'theta_stow', 'frac'): cols[k].append(np.full(n, base[k], float))
    D = {k: np.concatenate(v) if v else np.array([]) for k, v in cols.items()}
    D['_n_base'] = n_base; D['_n_base_ok'] = n_ok
    return D

GAPS = (0.5, 0.75, 1.0)
def enumerate_gaps(gs=GAPS, **kw):
    parts = [enumerate_all(g=g, **kw) for g in gs]
    D = {k: np.concatenate([p[k] for p in parts]) for k in parts[0] if not k.startswith('_')}
    D['_n_base'] = sum(p['_n_base'] for p in parts); D['_n_base_ok'] = sum(p['_n_base_ok'] for p in parts); return D

def pareto(D, idx):
    """non-dominated rows among idx for: max A, max A_active, min mass, min facets."""
    X = np.c_[-D['A'][idx], -D['A_active'][idx], D['mass'][idx], D['facets'][idx]]
    order = np.lexsort((X[:, 3], X[:, 2], X[:, 1], X[:, 0])); X = X[order]; ids = idx[order]
    F = np.empty((0, 4)); keep = []
    for k in range(len(X)):
        x = X[k]
        if len(F):
            le = np.all(F <= x, axis=1)
            if np.any(le & np.any(F < x, axis=1)): continue
            if np.any(le): continue            # exact duplicate of a front point
        F = np.vstack([F, x]); keep.append(ids[k])
    return np.array(keep)

def row(D, i, extra=True):
    r = {k: float(D[k][i]) for k in ('a', 'b', 'alpha', 'T', 'g', 'beta', 'theta_lim', 'theta_stow', 'frac', 'R', 'C', 'W', 'L', 'H', 'A', 'A_top', 'A_active', 'mass', 'crease', 'facets', 'xcomp')}
    r['R'] = int(r['R']); r['C'] = int(r['C']); r['facets'] = int(r['facets'])
    r['fill_pct'] = 100*r['W']*r['L']*r['H']/(V.ENV['W']*V.ENV['L']*V.ENV['H']); r['area_per_footprint'] = r['A']/(r['W']*r['L'])
    r['margin_W'] = V.ENV['W']-r['W']; r['margin_L'] = V.ENV['L']-r['L']; r['margin_H'] = V.ENV['H']-r['H']
    return r


def subsets(D, mgn=1.0, tmin=1.0, fmax=64):
    m = D['mass'] <= V.MASS_BUDGET_G
    S = np.where(m)[0]
    rob = np.where(m & (D['W'] <= V.ENV['W']-mgn) & (D['L'] <= V.ENV['L']-mgn) & (D['H'] <= V.ENV['H']-mgn))[0]
    rt = rob[D['T'][rob] >= tmin - 1e-9]; rt64 = rt[D['facets'][rt] <= fmax]
    mi = rt[D['xcomp'][rt] >= XCOMP_MIN]; mi64 = mi[D['facets'][mi] <= fmax]
    st1 = mi64[np.abs(D['g'][mi64]-0.5) < 1e-9]
    st1a = mi[np.abs(D['g'][mi]-0.5) < 1e-9]
    return dict(strict_all=S, robust_all=rob, robust_T1=rt, robust_T1_le64=rt64, miura_T1=mi, miura_T1_le64=mi64, stage1_le64=st1, stage1_all=st1a)

if __name__ == '__main__':
    t0 = time.time(); out = {}
    D = enumerate_gaps(); N = len(D['A']); print('rows', N, 'bases', D['_n_base'], 'feasible', D['_n_base_ok'], round(time.time()-t0, 1), 's', flush=True)
    out['grid'] = GRID; out['n_rows_fit_envelope'] = N; out['n_base_combinations'] = D['_n_base']; out['n_base_feasible_thick'] = D['_n_base_ok']
    out['constraints'] = dict(envelope_mm=V.ENV, mass_budget_g=V.MASS_BUDGET_G, stow_margin_deg=V.STOW_MARGIN_DEG, robust_margin_mm=1.0, tmin_selection_mm=1.0, facet_cap=64, xcomp_min=XCOMP_MIN,
                              g_mm_options=list(GAPS), land_mm=0.10, bevel_deg_preferred=70, min_back_face_mm=3.0, cell_margin_mm=V.CELL_MARGIN)
    SS = subsets(D); out['counts'] = {k: int(len(v)) for k, v in SS.items()}
    def best(idx, key): i = idx[np.argmax(D[key][idx])]; return row(D, i)
    out['best'] = {k: dict(area=best(v, 'A'), active=best(v, 'A_active')) for k, v in SS.items()}
    for k, v in out['best'].items():
        for w in ('area', 'active'):
            r = v[w]; print(k, w, {x: round(y, 2) if isinstance(y, float) else y for x, y in r.items() if x in ('a', 'b', 'alpha', 'T', 'R', 'C', 'facets', 'A', 'A_active', 'mass', 'W', 'L', 'H')})
    out['pareto_strict'] = [row(D, i) for i in pareto(D, SS['strict_all'])]
    out['pareto_robust_T1_le64'] = [row(D, i) for i in pareto(D, SS['robust_T1_le64'])]
    out['pareto_miura_T1'] = [row(D, i) for i in pareto(D, SS['miura_T1'])]
    out['pareto_miura_T1_le64'] = [row(D, i) for i in pareto(D, SS['miura_T1_le64'])]
    out['pareto_stage1_le64'] = [row(D, i) for i in pareto(D, SS['stage1_le64'])]
    print('pareto sizes', len(out['pareto_strict']), len(out['pareto_miura_T1']), len(out['pareto_miura_T1_le64']), round(time.time()-t0, 1), 's', flush=True)
    def env_by(key, idx):
        res = []
        for val in sorted(set(D[key][idx].tolist())):
            m = idx[D[key][idx] == val]; i = m[np.argmax(D['A'][m])]; j = m[np.argmax(D['A_active'][m])]
            res.append(dict(value=val, best_area=float(D['A'][i]), best_area_cfg=row(D, i), best_active=float(D['A_active'][j]), best_active_cfg=row(D, j), n=int(len(m))))
        return res
    out['by_param'] = {nm: {k: env_by(k, SS[nm]) for k in ('alpha', 'a', 'b', 'T')} for nm in ('miura_T1', 'miura_T1_le64', 'stage1_le64')}
    def cfg_table(nm):
        tab = []
        for R in range(2, 13):
            for C in range(2, 17):
                rt = SS[nm]; m = rt[(D['R'][rt] == R) & (D['C'][rt] == C)]
                if len(m): i = m[np.argmax(D['A'][m])]; tab.append(dict(R=R, C=C, A=float(D['A'][i]), a=float(D['a'][i]), b=float(D['b'][i]), alpha=float(D['alpha'][i]), T=float(D['T'][i]), g=float(D['g'][i]), beta=float(D['beta'][i]), A_active=float(D['A_active'][i]), mass=float(D['mass'][i])))
        return tab
    out['by_config_revised'] = cfg_table('miura_T1'); out['by_config_baseline_section'] = cfg_table('stage1_all')
    vol = D['W']*D['L']*D['H']/1000.0; edges = np.arange(2000, 60001, 2000); eb = []
    for nm in ('miura_T1',):
        for lo, hi in zip(edges[:-1], edges[1:]):
            idx = SS[nm]; m = idx[(D['A'][idx] >= lo) & (D['A'][idx] < hi)]
            if len(m): eb.append(dict(A_lo=int(lo), A_hi=int(hi), min_mass_g=float(D['mass'][m].min()), min_volume_cm3=float(vol[m].min()), n=int(len(m))))
    out['area_bins_miura_T1'] = eb
    rng = np.random.default_rng(1); idx = SS['miura_T1']; samp = rng.choice(idx, size=min(1500, len(idx)), replace=False)
    out['scatter_miura_T1'] = [dict(A=float(D['A'][i]), Aact=float(D['A_active'][i]), mass=float(D['mass'][i]), vol_cm3=float(vol[i]), facets=int(D['facets'][i])) for i in samp]
    json.dump(out, open('out/v2_sweep.json', 'w'), indent=1); print('sweep json', round(time.time()-t0, 1), 's', flush=True)
    # ---------------- relaxation studies: what each constraint costs (all other settings as above)
    relax = dict(land_gap=[], envelope_height=[])
    G2 = dict(GRID); G2['T'] = [1.0, 1.5, 2.0]
    for g in (0.5, 0.75, 1.0, 1.5, 2.0):
        for ell in (0.02, 0.05, 0.10, 0.15, 0.20):
            Dg = enumerate_all(g=g, ell=ell, grid=G2); Dg['g'] = np.full(len(Dg['A']), g); Sg = subsets(Dg)
            if len(Sg['miura_T1_le64']) == 0: relax['land_gap'].append(dict(g=g, ell=ell, none=True)); continue
            ba = best(Sg['miura_T1'], 'A') if False else None
            i64 = Sg['miura_T1_le64'][np.argmax(Dg['A'][Sg['miura_T1_le64']])]; iun = Sg['miura_T1'][np.argmax(Dg['A'][Sg['miura_T1']])]
            relax['land_gap'].append(dict(g=g, ell=ell, best_le64=row(Dg, i64), best_any=row(Dg, iun)))
            print('relax g', g, 'ell', ell, round(Dg['A'][i64]), round(Dg['A'][iun]), flush=True)
    for H in (30.0, 35.0, 40.0, 50.0):
        env = dict(V.ENV); env['H'] = H; Dh = enumerate_gaps(env=env, grid=G2); Sh = subsets(Dh)
        idx = Sh['miura_T1_le64']; i64 = idx[np.argmax(Dh['A'][idx])]; idx2 = Sh['miura_T1']; iun = idx2[np.argmax(Dh['A'][idx2])]
        relax['envelope_height'].append(dict(H=H, best_le64=row(Dh, i64), best_any=row(Dh, iun)))
    json.dump(relax, open('out/v2_relax.json', 'w'), indent=1); print('relax done', round(time.time()-t0, 1), 's')
