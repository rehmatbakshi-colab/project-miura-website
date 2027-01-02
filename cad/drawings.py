"""Reference drawing set for R1' and R2, generated from the same parameters as the CAD model (multi-page PDF).
Usage: python3 drawings.py   ->  drawings/miura_drawings_R1p_R2.pdf  (+ one SVG per sheet)
The drawings are a first issue for review.  They carry no tolerances and are not manufacturing drawings."""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); sys.path.insert(0, HERE)
import numpy as np, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import Polygon, Rectangle
import miura_cad as MC

D = json.load(open('../public/data/site_designs.json'))['designs']
DES = {d['key']: d for d in D}
INK, DIM, CYAN, AMB = '#1b2430', '#555555', '#0b6f8a', '#b06a00'
os.makedirs('drawings', exist_ok=True)

def par(d): return dict(a=d['a'], b=d['b'], alpha=d['alpha'], R=d['R'], C=d['C'], T=d['T'], g=d['g'], beta=d['beta'], ell=d['ell'])
def frame(fig, title, sub, key, sheet):
    ax = fig.add_axes([0.03, 0.03, 0.94, 0.94]); ax.set_xlim(0, 1); ax.set_ylim(0, 1); ax.axis('off')
    ax.add_patch(Rectangle((0, 0), 1, 1, fill=False, lw=1.2, ec=INK))
    ax.add_patch(Rectangle((0.58, 0), 0.42, 0.075, fill=False, lw=0.8, ec=INK))
    ax.text(0.59, 0.052, f'PROJECT MIURA  |  {title}', fontsize=8.5, weight='bold', color=INK); ax.text(0.59, 0.032, sub, fontsize=7, color=INK)
    ax.text(0.59, 0.012, f'Design {key}   Sheet {sheet}   Units: mm, degrees   Status: first issue, no tolerances, not for manufacture', fontsize=5.6, color=INK)
    return ax

def dimline(ax, p, q, txt, off=(0, 0), fs=7):
    ax.annotate('', xy=q, xytext=p, arrowprops=dict(arrowstyle='<->', lw=0.7, color=DIM)); ax.text((p[0]+q[0])/2+off[0], (p[1]+q[1])/2+off[1], txt, fontsize=fs, ha='center', va='center', color=INK, bbox=dict(fc='white', ec='none', pad=0.6))

def crease_sheet(pdf, key):
    d = DES[key]; p = par(d); P = MC.verts(p, 0.0); fig = plt.figure(figsize=(11.69, 8.27)); frame(fig, 'Crease pattern (flat)', f"{d['label']}: {p['R']} rows x {p['C']} columns, {d['facets']} facets", key, 'A')
    ax = fig.add_axes([0.08, 0.16, 0.56, 0.74]); ax.set_aspect('equal'); ax.axis('off')
    for i in range(p['C']):
        for j in range(p['R']):
            q = np.array([P[i, j], P[i+1, j], P[i+1, j+1], P[i, j+1]])[:, :2]; ax.add_patch(Polygon(q, fill=False, ec=CYAN if True else INK, lw=0.8))
    for i in range(p['C']+1):
        for j in range(p['R']): pass
    W, L = d['flat']['W'], d['flat']['L']
    dimline(ax, (0, -8), (W, -8), f'{W:.2f}'); dimline(ax, (-8, 0), (-8, L), f'{L:.2f}'); ax.set_xlim(-16, W+6); ax.set_ylim(-16, L+6)
    t = MC.cellvals(p, 0.0)  # u, v, t, s at flat
    tb = fig.add_axes([0.66, 0.30, 0.31, 0.6]); tb.axis('off')
    rows = [('Facet edge a', f"{p['a']} mm"), ('Facet edge b', f"{p['b']} mm"), ('Sector angle alpha', f"{p['alpha']} deg"), ('Rows x columns', f"{p['R']} x {p['C']}"), ('Facets', str(d['facets'])), ('Panel thickness T', f"{p['T']} mm"),
            ('Hinge gap g', f"{p['g']} mm"), ('Back bevel beta', f"{p['beta']} deg"), ('Land ell (placeholder)', f"{p['ell']} mm"), ('Flat footprint', f'{W:.2f} x {L:.2f} mm'), ('Physical area', f"{d['A']:.0f} mm2"),
            ('Thick-panel limit', f"{d['theta_lim']:.3f} deg"), ('Stow angle', f"{d['theta_stow']:.3f} deg")]
    for n, (k, v) in enumerate(rows): tb.text(0, 1-0.055*n, k, fontsize=8, va='top', color=INK); tb.text(0.62, 1-0.055*n, v, fontsize=8, va='top', color=INK, weight='bold')
    tb.text(0, 1-0.055*len(rows)-0.03, 'All creases are hinge axes on the cell-side face.\nFlat state shown; the model is one degree of freedom.', fontsize=7, va='top', color=DIM)
    pdf.savefig(fig); fig.savefig(f'drawings/{key}_A_crease_pattern.svg'); plt.close(fig)

def stowed_sheet(pdf, key):
    d = DES[key]; p = par(d); th = d['theta_stow']; P = MC.verts(p, th); fig = plt.figure(figsize=(11.69, 8.27)); frame(fig, 'Stowed pack, general arrangement', f"{d['label']} at {th:.2f} deg (0.5 deg below the thick-panel limit)", key, 'B')
    u, v, t, s = MC.cellvals(p, th); bb = d['solid_bbox_stow']; polys = []
    for i in range(p['C']):
        for j in range(p['R']):
            fr = MC.facet_frame(P, i, j); top = MC.inset(fr['poly'], p['g']/2); back = MC.inset(fr['poly'], p['g']/2 + (p['T']-p['ell'])*math.tan(math.radians(p['beta'])))
            to3 = lambda pt, dep: fr['q0'] + fr['f1']*pt[0] + fr['f2']*pt[1] - fr['n']*dep
            polys.append((np.array([to3(x, 0) for x in top]), np.array([to3(x, p['T']) for x in back])))
    allp = np.vstack([q for a, b in polys for q in (a, b)]); mn, mx = allp.min(0), allp.max(0); sz = mx-mn
    views = [('Top (x-y)', (0, 1), (0.05, 0.42, 0.42, 0.5)), ('Front (x-z)', (0, 2), (0.05, 0.10, 0.42, 0.26)), ('Side (y-z)', (1, 2), (0.53, 0.10, 0.42, 0.26))]
    for name, (ix, iy), box in views:
        ax = fig.add_axes(box); ax.set_aspect('equal'); ax.axis('off'); ax.set_title(name, fontsize=8, loc='left', color=INK)
        for a, b in polys:
            ax.add_patch(Polygon(a[:, [ix, iy]], fill=False, ec=CYAN, lw=0.5)); ax.add_patch(Polygon(b[:, [ix, iy]], fill=False, ec='#999999', lw=0.35, ls='--'))
        x0, x1, y0, y1 = mn[ix], mx[ix], mn[iy], mx[iy]
        env = {0: 100, 1: 100, 2: 30}; ex0 = (x0+x1)/2-env[ix]/2; ey0 = (y0 if iy == 2 else (y0+y1)/2-env[iy]/2)
        ax.add_patch(Rectangle((ex0, ey0), env[ix], env[iy], fill=False, ec=AMB, lw=0.8, ls='-.'))
        dimline(ax, (x0, y0-4), (x1, y0-4), f'{sz[ix]:.2f}'); dimline(ax, (x1+4, y0), (x1+4, y1), f'{sz[iy]:.2f}', off=(5, 0)); ax.set_xlim(ex0-8, ex0+env[ix]+14); ax.set_ylim(ey0-12, ey0+env[iy]+8)
    tb = fig.add_axes([0.53, 0.42, 0.42, 0.5]); tb.axis('off')
    tx = [f"Solid bounding box (CAD): {bb['W']:.2f} x {bb['L']:.2f} x {bb['H']:.2f}", f"Kinematic pack incl. 1 mm hinge allowance: {d['W']:.2f} x {d['L']:.2f} x {d['H']:.2f}", 'Amber dash-dot: 100 x 100 x 30 mm envelope', 'Cyan: cell-side outline of each panel; grey dashed: back face', '', 'Dimensions on the views are the extents of the drawn panel outlines.', 'Hinge hardware is not drawn: none is designed.']
    for n, line in enumerate(tx): tb.text(0, 1-0.08*n, line, fontsize=8, va='top', color=INK)
    pdf.savefig(fig); fig.savefig(f'drawings/{key}_B_stowed_views.svg'); plt.close(fig)

def section_sheet(pdf):
    fig = plt.figure(figsize=(11.69, 8.27)); frame(fig, 'Hinge section detail', "R1' and R2 panel edges, flat state, enlarged (not to a stated scale)", 'R1p, R2', 'C')
    for n, key in enumerate(('R1p', 'R2')):
        d = DES[key]; g, T, ell, beta = d['g'], d['T'], d['ell'], math.radians(d['beta']); xb = g/2 + (T-ell)*math.tan(beta)
        ax = fig.add_axes([0.05+0.47*n, 0.30, 0.43, 0.55]); ax.set_aspect('equal'); ax.axis('off'); ax.set_title(f"{d['label']}: g {g} mm, beta {d['beta']} deg, ell {ell} mm, T {T} mm", fontsize=8, loc='left', color=INK)
        L = 1.4
        for sgn in (-1, 1):
            pts = [(sgn*(g/2), 0), (sgn*(g/2), -ell), (sgn*xb, -T), (sgn*(xb+L), -T), (sgn*(xb+L), 0)]
            ax.add_patch(Polygon(pts, fill=True, fc='#dfe9f1', ec=INK, lw=0.9))
        ax.plot([0, 0], [0.25, -T-0.2], color=AMB, lw=0.8, ls='-.'); ax.text(0, 0.32, 'hinge axis', fontsize=6.5, ha='center', color=AMB)
        dimline(ax, (-g/2, 0.18), (g/2, 0.18), f'g {g}'); dimline(ax, (xb+L+0.12, 0), (xb+L+0.12, -T), f'T {T}', off=(0.15, 0)); dimline(ax, (g/2+0.07, 0), (g/2+0.07, -ell), f'ell {ell}', off=(0.25, 0.04), fs=6)
        ax.text(xb*0.55, -T-0.22, f'beta {d["beta"]} deg from the panel normal', fontsize=6.5, ha='center', color=INK)
        ax.set_xlim(-xb-L-0.4, xb+L+0.6); ax.set_ylim(-T-0.5, 0.6)
        tb = fig.add_axes([0.05+0.47*n, 0.10, 0.43, 0.18]); tb.axis('off')
        for m, line in enumerate([f"Back-corner angle {d['gamma_back_deg']:.2f} deg, land-corner angle {d['gamma_land_deg']:.2f} deg ({d['limit_governed_by']} governs)", f"Closed-form limit {d['theta_lim']:.3f} deg; land growth that stops the pack fitting: {d['land_headroom_um_zero_margin']:.1f} um", 'The section is a placeholder shape, not a designed hinge.']): tb.text(0, 1-0.3*m, line, fontsize=7, va='top', color=INK)
    pdf.savefig(fig); fig.savefig('drawings/R1p_R2_C_hinge_section.svg'); plt.close(fig)

with PdfPages('drawings/miura_drawings_R1p_R2.pdf') as pdf:
    for k in ('R1p', 'R2'): crease_sheet(pdf, k); stowed_sheet(pdf, k)
    section_sheet(pdf)
print('drawings written:', sorted(os.listdir('drawings')))
