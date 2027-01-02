import { Link } from 'react-router-dom'
import { Callout, DataTable, KV, Page, type Col } from '../components/ui'
import { ConfigTable, CostFigure, Loading, ParamFigure, ParetoFigure, RelaxFigure } from '../charts/Charts2'
import { BASELINE, DESIGNS, ORIGINAL, SELECTED, design, pct, signed, fix } from '../lib/designs'
import { DATA_FILES, type DesignRec } from '../data'
import { useOpt } from '../lib/useOpt'

const fmt0 = (x: number) => Math.round(x).toLocaleString('en-US')
const VERDICT: Record<DesignRec['key'], string> = {
  R1p: 'Baseline. Unchanged from version 1.0.',
  R0: 'Original design. Does not fit the envelope (pack 287 × 160 mm); kept as a reference.',
  RA: 'Most area that the R1′ hinge section allows. Active area falls.',
  R2: 'Selected by the stated rule. Needs the revised hinge section.',
  RC: 'Most active area with the revised section. 36 facets; only 1.9 mm of height margin.',
  RD: 'Rejected: 210 facets, very long hinge lines, 233 g.',
  RE: 'Rejected: α = 85° folds as a one-way accordion, not a Miura fold.',
}
type Row = DesignRec & { verdict: string }
const cols: Col<Row>[] = [
  { key: 'label', head: 'Design' },
  { key: 'facets', head: 'Facets', num: true, fmt: (_, r) => `${r.facets} (${r.R}×${r.C})` },
  { key: 'a', head: 'a × b × α', fmt: (_, r) => `${r.a} × ${r.b} × ${r.alpha}°` },
  { key: 'g', head: 'Section g / β', fmt: (_, r) => `${r.g} mm / ${r.beta}°` },
  { key: 'A', head: 'Area (mm²)', num: true, fmt: (_, r) => fmt0(r.A) },
  { key: 'A_active', head: 'Active (mm²)', num: true, fmt: (_, r) => fmt0(r.A_active) },
  { key: 'mass', head: 'Mass (g)', num: true, fmt: (_, r) => r.mass.toFixed(0) },
  { key: 'theta_stow', head: 'Stow θ', num: true, fmt: (_, r) => `${r.theta_stow.toFixed(2)}°` },
  { key: 'W', head: 'Pack W × L × H (mm)', num: true, fmt: (_, r) => `${r.W.toFixed(1)} × ${r.L.toFixed(1)} × ${r.H.toFixed(1)}` },
  { key: 'land_headroom_um_zero_margin', head: 'Land headroom', num: true, fmt: (_, r) => r.land_headroom_um_zero_margin == null ? 'n/a (never fits)' : `${r.land_headroom_um_zero_margin.toFixed(1)} µm` },
  { key: 'verdict', head: 'Verdict' },
]

export default function Optimisation() {
  const { opt, err } = useOpt()
  const A = design('RA')
  const rows: Row[] = DESIGNS.map((d) => ({ ...d, verdict: VERDICT[d.key] }))
  const likeActive = opt?.best.stage1_le64.active
  return (
    <Page title="Design optimisation and area improvement" lead={<>Can the array hold more area than R1′ and still fit the 100 × 100 × 30 mm envelope? A search over the whole design space says yes, by a large amount, but only if the hinge section changes, and only on paper.</>}>
      <Callout title="Result in one paragraph">
        <p style={{ margin: 0 }}>
          With the R1′ hinge section (gap 0.5 mm, bevel 70°, land 0.10 mm), the search finds very little: the best design for area (candidate A) has {signed(A.area_vs_baseline_pct)}% more physical area than R1′ but {signed(A.active_vs_baseline_pct)}% solar-active area, and the best design for active area gains {likeActive ? signed(pct(likeActive.A_active, BASELINE.A_active)) : '…'}%. R1′ is already close to the best that section allows. Widening the hinge gap to 0.75 mm and the bevel to 75° moves the limit enough to select <strong>R2</strong>: {SELECTED.facets} facets, {fmt0(SELECTED.A)} mm² ({signed(SELECTED.area_vs_baseline_pct)}%), {fmt0(SELECTED.A_active)} mm² active ({signed(SELECTED.active_vs_baseline_pct)}%). That gain rests on a hinge section nobody has designed or built, and on a land width whose tolerance is about {fix(SELECTED.land_headroom_um_zero_margin, 0)} µm.
        </p>
      </Callout>

      <h2 id="question" className="mt-8">The question and the rule</h2>
      <p>R1′ was shrunk from the original R0 to fit the envelope and keeps {((BASELINE.A / ORIGINAL.A) * 100).toFixed(0)}% of R0's area. Version 2.0 asks how much of that can be recovered. The answer is a set of designs, not one number, so the study reports the trade-offs and then applies one stated rule to pick a single design for the CAD model.</p>
      <KV rows={[
        ['Selection rule for R2', 'Largest physical area among designs that keep solar-active area at or above R1′, have at most 64 facets (no more complex than R0), use T ≥ 1 mm, stay in the Miura regime, weigh ≤ 300 g and fit the envelope with at least 1 mm margin in every direction.', 'A different rule selects a different design. Candidate C, for example, has more solar-active area than R2 (19,370 against 17,763 mm²) and fewer facets.'],
        ['No hidden score', 'No weighted sum is used anywhere.', 'Designs are compared on area, active area, mass and facet count separately (Pareto), and the selection rule above is applied to that set.'],
        ['Baseline figures', 'R1′ is reproduced exactly (area 19,897 mm², pack 99.70 × 99.08 × 23.92 mm, limit 50.33°) before any search.', 'R1′ was not adjusted to make R2 look better.'],
      ]} />

      <h2 id="definitions">Four different areas</h2>
      <p>Earlier versions of this study used the word "area" for more than one thing. They are now kept apart, and every table says which one it means.</p>
      <KV rows={[
        ['Physical area', 'Sum of the facet areas of the pattern: rows × columns × a × b × sin α.', 'A fixed property of the pattern. It does not change as the array folds.'],
        ['Projected area', 'Facet area seen along the base-plane normal at a given fold angle, with no shading.', 'Falls as the array folds. Not a measure of power.'],
        ['Solar-active area', 'Physical area less a 2.25 mm cell margin around every facet edge.', 'The area that could carry cells. Depends on the facet size: many small facets waste more.'],
        ['Effective illuminated area', 'The part of the active area that is lit and unshadowed for a chosen sun direction.', 'Computed by a z-buffer at the fold angles of the power study. The only one of the four that relates to power.'],
      ]} />

      <h2 id="method">What was searched</h2>
      <p>For each combination of facet sizes, sector angle, thickness and hinge section, the script works out the largest rows × columns layout that still fits. Each one is checked with the closed-form thick-panel limit (the fold angle at which 1 mm panels would touch), then stowed 0.5° below that limit, and then tested against the envelope.</p>
      {opt ? (
        <>
          <DataTable caption="Parameter grid" dense cols={[{ key: 'p', head: 'Parameter' }, { key: 'v', head: 'Values tried' }] as Col<{ p: string; v: string }>[]} rows={[
            { p: 'Sector angle α (deg)', v: opt.grid.alpha.join(', ') }, { p: 'Facet edge a (mm)', v: opt.grid.a.join(', ') }, { p: 'Facet edge b (mm)', v: opt.grid.b.join(', ') },
            { p: 'Thickness T (mm)', v: opt.grid.T.join(', ') }, { p: 'Hinge gap g (mm)', v: (opt.constraints.g_mm_options as number[]).join(', ') }, { p: 'Land ℓ (mm)', v: `${opt.constraints.land_mm} (placeholder, not varied in the main sweep)` },
            { p: 'Bevel β (deg)', v: '45, 55, 60, 65, 70, 75; the best one for each design is used (the bevel is capped at 75°)' }, { p: 'Rows and columns', v: '2 up to the largest that fits the envelope (at most 60)' },
          ]} />
          <p>{opt.n_base_combinations.toLocaleString('en-US')} combinations of sizes and angles were tried; {opt.n_base_feasible_thick.toLocaleString('en-US')} have a usable thick-panel section; {opt.n_rows_fit_envelope.toLocaleString('en-US')} rows-and-columns layouts fit the envelope. After the selection filters (T ≥ 1 mm, Miura regime, at most 64 facets) {opt.counts.miura_T1_le64.toLocaleString('en-US')} remain with a revised section and {opt.counts.stage1_le64.toLocaleString('en-US')} with the R1′ section.</p>
        </>
      ) : err ? <p className="text-mute">The optimisation data could not be loaded. The charts on this page need it; the table of designs below does not.</p> : <Loading what="optimisation data" />}
      <ul className="bul">
        <li><strong>Miura regime.</strong> Sector angles close to 90° make the pattern fold like a one-way accordion instead of a Miura fold. A layout counts as Miura only if it compacts in both directions (x-compaction ≥ 0.30 at stow). This removed several attractive-looking designs, such as candidate E.</li>
        <li><strong>Thin panels are not selected.</strong> T = 0.5 and 0.8 mm were swept, and they give more area, but there is no structural check for them, so selection starts at the baseline 1 mm.</li>
        <li><strong>Bevel capped at 75°.</strong> Steeper bevels produced knife-edge wedge panels. The first runs used 80° and inflated the gain by about 70%, so the cap was added and the runs repeated.</li>
        <li><strong>Mass.</strong> Panels from geometry (aluminium 2.7 g/cm³); hinge hardware, cells, wiring and a 55 g release allowance use the same placeholders as R1′.</li>
      </ul>

      {opt && (
        <>
          <h2 id="results">What the search found</h2>
          <ParamFigure opt={opt} param="alpha" />
          <ParamFigure opt={opt} param="a" />
          <ParamFigure opt={opt} param="b" />
          <p>Most of the gain comes from the hinge section, which is the gap between the two curves in each chart. Once the section is fixed, the area that fits is set by the fold limit and by how well the facet sizes divide the 100 mm width. Across the sector angles tried, the best area moves by roughly 10%, which is less than the hinge section moves it.</p>
          <ConfigTable opt={opt} />
          <ParetoFigure opt={opt} />
          <CostFigure opt={opt} what="mass" />
          <CostFigure opt={opt} what="volume" />
        </>
      )}

      <h2 id="candidates">The shortlist</h2>
      <DataTable caption="Designs carried through the full check (thick-panel limit, 3-D contact scan, CAD where marked)" cols={cols} rows={rows} dense />
      <p>Candidates A, R2 and C have a CAD model; R0 and R1′ do too. D and E were assessed numerically only and rejected for the reason given. Against the original R0, R2 has {signed(SELECTED.area_vs_R0_pct)}% of the area: no design that fits the envelope comes near R0's 63,670 mm², so the 60,000 mm² target is not met by any candidate.</p>

      <h2 id="r2">Why R2</h2>
      <ul className="bul">
        <li>It has the most physical area of the designs that keep the active area above R1′ and stay at 64 facets or fewer. Candidate C has more active area ({fmt0(design('RC').A_active)} mm²) but less physical area and only {(30 - design('RC').H).toFixed(1)} mm of height margin; it would be the choice if active area were the only aim.</li>
        <li>Its limit is governed by the back corner of the panel, with the land corner only {(SELECTED.gamma_back_deg - SELECTED.gamma_land_deg).toFixed(2)}° behind, so improving either the bevel or the land alone would buy almost nothing more.</li>
        <li>The 3-D contact scan gives {SELECTED.scan_3d_limit_deg}°, {SELECTED.scan_minus_closed_deg?.toFixed(3)}° from the closed form ({SELECTED.theta_lim.toFixed(3)}°). The CAD interference check finds no overlap at the stowed angle or 0.05° below the limit, and finds overlap at 0.30° above it.</li>
        <li>The stowed solid has a bounding box of {SELECTED.solid_bbox_stow.W.toFixed(2)} × {SELECTED.solid_bbox_stow.L.toFixed(2)} × {SELECTED.solid_bbox_stow.H.toFixed(2)} mm, inside the envelope.</li>
      </ul>
      <Callout title="Where R2 is fragile" kind="neg">
        <p style={{ margin: 0 }}>The land (the flat strip along each panel edge) may grow by only {fix(SELECTED.land_headroom_um_zero_margin)} µm before the stowed pack stops fitting, against {fix(BASELINE.land_headroom_um_zero_margin)} µm for R1′. Every optimum in the search is this tight, because the best designs sit right at the edge of the envelope. Real panels, hinge tolerances and the dispenser will all eat into that. R2 is a paper optimum, not a robust design.</p>
      </Callout>

      {opt && (
        <>
          <h2 id="relax">What each constraint costs</h2>
          <RelaxFigure opt={opt} />
          <p>Raising the envelope height from 30 mm to {Math.max(...opt.relax_height.map((r) => r.H))} mm changes nothing: the footprint and the hinge section set the limit, not the height. Relaxing the hinge gap or the land does change it, as the chart shows. Allowing more than 64 facets raises the best area to {fmt0(design('RD').A)} mm² (candidate D) but at the cost of 210 facets and 233 g, so it was rejected.</p>
        </>
      )}

      <h2 id="limits">Limits of this study</h2>
      <ul className="bul">
        <li>The grid has discrete values. A finer search might find slightly better designs, and it would not change the conclusion that the hinge section matters most.</li>
        <li>Only uniform Miura patterns were searched. Non-uniform patterns, trimmed boundaries, other fold patterns and multi-wing layouts were not.</li>
        <li>The thick-panel model takes rigid panels, a hinge axis on the top face and a single section. It has no hinge hardware, so a real hinge will reduce the limit.</li>
        <li>No structural analysis exists for R2, or for R1′. Thin-panel designs would need one.</li>
      </ul>
      <p>The data behind every chart is in <a href={`${import.meta.env.BASE_URL}${DATA_FILES.optimisation}`} download>site_optimisation.json</a>. The two designs are compared, with the CAD viewer, on <Link to="/compare">Baseline vs optimised design</Link>.</p>
    </Page>
  )
}
