import { Link } from 'react-router-dom'
import { Callout, DataTable, Page, type Col } from '../components/ui'
import { EffectiveFigure, LifeFigure, ProjectedFigure } from '../charts/Charts2'
import { LazyCompare } from '../viewer/LazyViewer'
import { BASELINE, ORIGINAL, SELECTED, perfOf, pct, signed, type DesignKey, fix } from '../lib/designs'
import { DATA_FILES, type DesignRec } from '../data'

const n0 = (x: number) => Math.round(x).toLocaleString('en-US')
const stowRow = (k: DesignKey) => { const s = perfOf(k)!.fold_sweep; return s[s.length - 1].normal }
const hemiStow = (k: DesignKey) => { const h = perfOf(k)!.hemisphere, keys = Object.keys(h); return h[keys[keys.length - 1]].mean_lit_over_flat }

type Row = { item: string; r1: string; r2: string; r0: string; change: string }
function rows(a: DesignRec, b: DesignRec, z: DesignRec): Row[] {
  const pa = perfOf('R1p')!, pb = perfOf('R2')!, pz = perfOf('R0')!
  const ch = (x: number, y: number, d = 1) => `${signed(pct(y, x), d)}%`
  return [
    { item: 'Layout (rows × columns), facets', r1: `${a.R} × ${a.C}, ${a.facets}`, r2: `${b.R} × ${b.C}, ${b.facets}`, r0: `${z.R} × ${z.C}, ${z.facets}`, change: `${b.facets - a.facets >= 0 ? '+' : '−'}${Math.abs(b.facets - a.facets)} facets` },
    { item: 'Facet sides a × b, sector angle α', r1: `${a.a} × ${a.b} mm, ${a.alpha}°`, r2: `${b.a} × ${b.b} mm, ${b.alpha}°`, r0: `${z.a} × ${z.b} mm, ${z.alpha}°`, change: '' },
    { item: 'Hinge section (gap, bevel, land), thickness', r1: `${a.g} mm, ${a.beta}°, ${a.ell} mm; T ${a.T} mm`, r2: `${b.g} mm, ${b.beta}°, ${b.ell} mm; T ${b.T} mm`, r0: `${z.g} mm, ${z.beta}°, ${z.ell} mm; T ${z.T} mm`, change: 'R2 section is revised' },
    { item: 'Physical area (mm²)', r1: n0(a.A), r2: n0(b.A), r0: n0(z.A), change: ch(a.A, b.A) },
    { item: 'Solar-active area (mm²)', r1: n0(a.A_active), r2: n0(b.A_active), r0: n0(z.A_active), change: ch(a.A_active, b.A_active) },
    { item: 'Projected area at stow, no shading (mm²)', r1: n0(stowRow('R1p').unshaded_mm2), r2: n0(stowRow('R2').unshaded_mm2), r0: n0(stowRow('R0').unshaded_mm2), change: ch(stowRow('R1p').unshaded_mm2, stowRow('R2').unshaded_mm2) },
    { item: 'Effective illuminated active area, flat, sun normal (mm²)', r1: n0(pa.fold_sweep[0].normal.effective_illuminated_active_mm2), r2: n0(pb.fold_sweep[0].normal.effective_illuminated_active_mm2), r0: n0(pz.fold_sweep[0].normal.effective_illuminated_active_mm2), change: ch(pa.fold_sweep[0].normal.effective_illuminated_active_mm2, pb.fold_sweep[0].normal.effective_illuminated_active_mm2) },
    { item: 'Effective illuminated active area, stowed, sun normal (mm²)', r1: n0(stowRow('R1p').effective_illuminated_active_mm2), r2: n0(stowRow('R2').effective_illuminated_active_mm2), r0: n0(stowRow('R0').effective_illuminated_active_mm2), change: ch(stowRow('R1p').effective_illuminated_active_mm2, stowRow('R2').effective_illuminated_active_mm2) },
    { item: 'Flat-wing power, sun normal, estimate (W)', r1: pa.P_flat_normal_real_W.toFixed(2), r2: pb.P_flat_normal_real_W.toFixed(2), r0: pz.P_flat_normal_real_W.toFixed(2), change: ch(pa.P_flat_normal_real_W, pb.P_flat_normal_real_W) },
    { item: 'Mean power of the stowed array, as a fraction of the flat array (all sun directions)', r1: hemiStow('R1p').toFixed(2), r2: hemiStow('R2').toFixed(2), r0: hemiStow('R0').toFixed(2), change: 'R2 loses more by folding' },
    { item: 'Array mass (g)', r1: a.mass.toFixed(0), r2: b.mass.toFixed(0), r0: z.mass.toFixed(0), change: ch(a.mass, b.mass) },
    { item: 'Thick-panel fold limit / stow angle', r1: `${a.theta_lim.toFixed(2)}° / ${a.theta_stow.toFixed(2)}°`, r2: `${b.theta_lim.toFixed(2)}° / ${b.theta_stow.toFixed(2)}°`, r0: `${z.theta_lim.toFixed(2)}° / ${z.theta_stow.toFixed(2)}°`, change: '' },
    { item: 'Stowed pack, kinematic (mm)', r1: `${a.W.toFixed(1)} × ${a.L.toFixed(1)} × ${a.H.toFixed(1)}`, r2: `${b.W.toFixed(1)} × ${b.L.toFixed(1)} × ${b.H.toFixed(1)}`, r0: `${z.W.toFixed(1)} × ${z.L.toFixed(1)} × ${z.H.toFixed(1)} (does not fit)`, change: 'both fit' },
    { item: 'Stowed solid bounding box, CAD (mm)', r1: `${a.solid_bbox_stow.W.toFixed(2)} × ${a.solid_bbox_stow.L.toFixed(2)} × ${a.solid_bbox_stow.H.toFixed(2)}`, r2: `${b.solid_bbox_stow.W.toFixed(2)} × ${b.solid_bbox_stow.L.toFixed(2)} × ${b.solid_bbox_stow.H.toFixed(2)}`, r0: `${z.solid_bbox_stow.W.toFixed(1)} × ${z.solid_bbox_stow.L.toFixed(1)} × ${z.solid_bbox_stow.H.toFixed(1)}`, change: '' },
    { item: 'Flat (deployed) footprint (mm)', r1: `${a.flat.W.toFixed(1)} × ${a.flat.L.toFixed(1)}`, r2: `${b.flat.W.toFixed(1)} × ${b.flat.L.toFixed(1)}`, r0: `${z.flat.W.toFixed(1)} × ${z.flat.L.toFixed(1)}`, change: '' },
    { item: 'Land growth that stops the pack fitting (µm)', r1: fix(a.land_headroom_um_zero_margin), r2: fix(b.land_headroom_um_zero_margin), r0: 'n/a', change: 'both are microns' },
    { item: 'Orbital lifetime, open / stowed, F10.7 150 (yr)', r1: `${pa.drag.life_yr_open['150'].toFixed(2)} / ${pa.drag.life_yr_stowed['150'].toFixed(2)}`, r2: `${pb.drag.life_yr_open['150'].toFixed(2)} / ${pb.drag.life_yr_stowed['150'].toFixed(2)}`, r0: `${pz.drag.life_yr_open['150'].toFixed(2)} / ${pz.drag.life_yr_stowed['150'].toFixed(2)}`, change: `open vs stowed: ${pa.drag.open_vs_stowed_pct_F150.toFixed(1)}% and ${pb.drag.open_vs_stowed_pct_F150.toFixed(1)}%` },
  ]
}
const cols: Col<Row>[] = [
  { key: 'item', head: 'Quantity' }, { key: 'r1', head: "R1′ baseline", num: true }, { key: 'r2', head: 'R2 optimised', num: true }, { key: 'r0', head: 'R0 original', num: true }, { key: 'change', head: 'R2 against R1′' },
]

export default function Compare() {
  const table = rows(BASELINE, SELECTED, ORIGINAL)
  return (
    <Page title="Baseline vs optimised design" lead={<>R1′ is the design the site was built around. R2 is the candidate the optimisation selected. Both are drawn from the CAD model, folded together, and compared with the same definitions of area, power and drag. R0, the original, is in the table for context.</>}>
      <Callout title="Read this first">
        <p style={{ margin: 0 }}>R2 is a paper result. It needs a hinge section (gap 0.75 mm, bevel 75°) that has not been designed, and its land tolerance is about {fix(SELECTED.land_headroom_um_zero_margin, 0)} µm. It has not been analysed structurally, prototyped or tested. R1′ is unchanged from version 1.0; its numbers here are the ones the rest of the site uses.</p>
      </Callout>
      <div className="mt-6"><LazyCompare height={480} /></div>

      <h2 id="table">Numbers side by side</h2>
      <DataTable caption="R1′, R2 and R0 from the same model and the same definitions" cols={cols} rows={table} dense />
      <p>Every number comes from <a href={`${import.meta.env.BASE_URL}${DATA_FILES.designs}`} download>site_designs.json</a> and <a href={`${import.meta.env.BASE_URL}${DATA_FILES.perf2}`} download>site_perf.json</a>, and the percentages are worked out on this page from those values. Power figures use 28% cell efficiency (unverified) and a 0.97 wiring factor, with no temperature or end-of-life loss, so they are for comparison only.</p>

      <h2 id="reading">How to read the comparison</h2>
      <ul className="bul">
        <li><strong>Area.</strong> R2 has {signed(pct(SELECTED.A, BASELINE.A))}% more physical area and {signed(pct(SELECTED.A_active, BASELINE.A_active))}% more solar-active area than R1′. It has {signed(SELECTED.area_vs_R0_pct)}% of R0's area, so the 60,000 mm² target is still not met.</li>
        <li><strong>Power.</strong> The extra area helps only when the array is open and the sun is roughly normal to it. Stowed, R2 collects a smaller share of the flat array's power than R1′ does ({hemiStow('R2').toFixed(2)} against {hemiStow('R1p').toFixed(2)}, averaged over sun directions), because its facets tilt more steeply when packed.</li>
        <li><strong>Drag.</strong> Opening R2 shortens the 500 km lifetime by {Math.abs(perfOf('R2')!.drag.open_vs_stowed_pct_F150).toFixed(1)}% (R1′: {Math.abs(perfOf('R1p')!.drag.open_vs_stowed_pct_F150).toFixed(1)}%). That is a slightly larger lever, still small beside solar activity.</li>
        <li><strong>Mass.</strong> R2 is {(SELECTED.mass - BASELINE.mass).toFixed(0)} g heavier, mostly hinge hardware and cells. Only the panel share follows from the CAD volume; hinge hardware and the release allowance are placeholders.</li>
        <li><strong>Fit.</strong> Both fit the envelope as modelled. R2 has a little more margin in width and length and less in height; neither margin allows for dispenser tolerance.</li>
      </ul>
      <ProjectedFigure />
      <EffectiveFigure />
      <LifeFigure />

      <h2 id="not-demonstrated">What this study does not demonstrate</h2>
      <p>The version 2.0 work is a calculation and CAD study. It does not show any of the following, and nothing on this site should be read as claiming it.</p>
      <ul className="bul">
        <li>That R2, or R1′, can be manufactured. No hinge hardware, knuckles or notches are designed, and the CAD pins are markers.</li>
        <li>That the revised hinge section (gap 0.75 mm, bevel 75°, land 0.10 mm) can be produced to the tolerance R2 needs, about {fix(SELECTED.land_headroom_um_zero_margin, 0)} µm on the land.</li>
        <li>Any structural result for R2 or R1′: no finite-element analysis, no launch-load case, no stiffness test. The only finite-element work is for the older R0 design.</li>
        <li>How the stowed 100 × 100 × 30 mm pack attaches to the satellite, is released, or travels to the wing pose used in the drag model. The CAD expands the wing about the pack centre for display only.</li>
        <li>Any measured power, drag, thermal or vibration result. Cell efficiency is unverified, and temperature, end-of-life and packing losses are placeholders.</li>
        <li>That the selected design is best in any sense beyond the stated rule. A search of uniform Miura patterns on a fixed grid cannot rule out better non-uniform or trimmed patterns.</li>
        <li>Anything about flight qualification or regulation.</li>
      </ul>
      <p>The search behind R2 is on <Link to="/optimisation">Design optimisation</Link>; the CAD files are listed on <Link to="/cad">CAD development</Link>.</p>
    </Page>
  )
}
