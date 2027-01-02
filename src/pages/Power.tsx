import { Callout, DataTable, Eq, Page, type Col } from '../components/ui'
import { PowerHemisphereFigure, PowerPolarFigure, PowerSunFigure } from '../charts/Charts'
import { F, f2, f3 } from '../lib/facts'
import { power } from '../data'
import { EffectiveFigure } from '../charts/Charts2'
import { BASELINE, SELECTED, perfOf, pct, signed } from '../lib/designs'
import { Link } from 'react-router-dom'

type Step = { stage: string; factor: string; w: number; status: string }
const steps: Step[] = [
  { stage: 'Ideal: facet area × 1361 W/m² × 28%', factor: '—', w: F.pIdeal, status: 'efficiency unverified' },
  { stage: 'Cell packing (cut-to-shape cells, 2.25 mm margin)', factor: f3(power.packing), w: F.pIdeal * power.packing, status: 'calculated' },
  { stage: 'Wiring', factor: f2(power.wiring), w: F.pReal, status: 'assumption' },
  { stage: 'Temperature 0.92 × end of life 0.90', factor: f3(power.placeholders_temp_eol), w: F.pReal2, status: 'placeholder' },
]
const cols: Col<Step>[] = [{ key: 'stage', head: 'Stage' }, { key: 'factor', head: 'Factor', num: true }, { key: 'w', head: 'Peak power (W)', num: true, fmt: (v) => (+(v as number)).toFixed(3) }, { key: 'status', head: 'Basis' }]
type H = { th: string; ratio: number; frac: number; polar: number; gain: number }
const hrows: H[] = Object.entries(power.hemisphere).map(([k, v]) => ({ th: (+k).toFixed(2), ratio: v.ratio, frac: v.frac_folded_gt_flat, polar: v.min_polar_where_folded_gt_flat, gain: v.max_gain }))
const hcols: Col<H>[] = [
  { key: 'th', head: 'θ (deg)', num: true }, { key: 'ratio', head: 'Mean folded ÷ flat', num: true, fmt: (v) => (+(v as number)).toFixed(3) },
  { key: 'frac', head: 'Directions where folded wins', num: true, fmt: (v) => `${((v as number) * 100).toFixed(0)}%` },
  { key: 'polar', head: 'Only beyond sun angle (deg)', num: true, fmt: (v) => (+(v as number)).toFixed(0) },
  { key: 'gain', head: 'Best case folded ÷ flat', num: true, fmt: (v) => `${(+(v as number)).toFixed(1)}×` },
]

export default function Power() {
  return (
    <Page title="Power analysis" lead={<>Does folding the array let it regulate power? The calculation says folding changes the power, but almost always downward. This page shows the method, the numbers and the cases where folding helps.</>}>
      <h2 id="method" className="mt-6">Method</h2>
      <p>Ideal power is the facet area projected toward the sun, times solar flux and cell efficiency. Facets are tested for self-shading by ray casting from the sun direction onto the folded surface, so only lit area counts.</p>
      <Eq block tex={String.raw`P(\theta,\hat{s}) = G_0\,\eta \sum_{k\,\in\,\text{lit}} A_k\,\max(0,\ \hat n_k\cdot\hat s)`} />
      <p>G₀ = 1361 W/m² and η = 0.28. The efficiency is taken from the project brief and has not been checked against a cell data sheet, so every power figure here inherits that uncertainty. Orbit-average power, eclipse, battery and power electronics are not modelled.</p>
      <DataTable caption="From ideal to realistic peak power, flat array, sun normal" cols={cols} rows={steps} />
      <p>A realistic peak is {f2(F.pReal)} W, and {f2(F.pReal2)} W once placeholder temperature and ageing factors are applied. The ideal power of the stowed pack with the sun normal to its base plane is {f2(F.pStowNormal)} W.</p>

      <h2 id="fold">Power against fold angle</h2>
      <PowerSunFigure />
      <PowerPolarFigure />

      <h2 id="average">Averaged over sun directions</h2>
      <PowerHemisphereFigure />
      <DataTable caption="Folded array against flat array, 200 sun directions" cols={hcols} rows={hrows} />
      <Callout title="Reading the result"><p style={{ margin: 0 }}>Partial folding does not raise power compared with the same array laid flat. On average it lowers it, from 98% at θ = 10° to 49% at the stow angle. The folded array does better than the flat one only when the sun is far from the normal (more than about 75°), where the flat array collects very little anyway; that is true for 15% to 20% of directions.</p></Callout>
      <p>So folding works as a throttle: it can reduce power, and it can hold the pack small, but the evidence here does not support it as a way to gain power. Whether a throttle is useful depends on a power budget this study does not have.</p>

      <h2 id="r2">R2 against R1′</h2>
      <p>The optimised design R2 (<Link to="/compare">Baseline vs optimised</Link>) was run through the same method, with the same cell efficiency, a 0.5 mm z-buffer for shading, and 60 sun directions for the hemisphere average. The numbers are for comparing the two designs, not predictions of power: the cell efficiency is unverified and the temperature and end-of-life factors are placeholders.</p>
      <DataTable caption="R1′ and R2, same model" cols={[{ key: 'q', head: 'Quantity' }, { key: 'r1', head: 'R1′', num: true }, { key: 'r2', head: 'R2', num: true }, { key: 'd', head: 'R2 against R1′' }] as Col<{ q: string; r1: string; r2: string; d: string }>[]} rows={(() => {
        const a = perfOf('R1p')!, b = perfOf('R2')!, last = (x: typeof a) => x.fold_sweep[x.fold_sweep.length - 1].normal, hs = (x: typeof a) => { const h = x.hemisphere, k = Object.keys(h); return h[k[k.length - 1]].mean_lit_over_flat }
        return [
          { q: 'Solar-active area (mm²)', r1: BASELINE.A_active.toFixed(0), r2: SELECTED.A_active.toFixed(0), d: `${signed(pct(SELECTED.A_active, BASELINE.A_active))}%` },
          { q: 'Flat array, sun normal: power estimate (W)', r1: a.P_flat_normal_real_W.toFixed(2), r2: b.P_flat_normal_real_W.toFixed(2), d: `${signed(pct(b.P_flat_normal_real_W, a.P_flat_normal_real_W))}%` },
          { q: 'Stowed pack, sun normal to base: power estimate (W)', r1: last(a).power_real_W.toFixed(2), r2: last(b).power_real_W.toFixed(2), d: `${signed(pct(last(b).power_real_W, last(a).power_real_W))}%` },
          { q: 'Stowed ÷ flat, mean over sun directions', r1: hs(a).toFixed(3), r2: hs(b).toFixed(3), d: 'R2 loses more by folding' },
        ]
      })()} />
      <EffectiveFigure />
      <p>R2 collects more when open, because it has more active area. It collects a smaller fraction of that when stowed, because its facets stand steeper (74° against 67° from the base). So the conclusion above holds for both designs, and slightly more strongly for R2: folding is a throttle, and the larger array is a gain only when it is deployed.</p>

      <h2 id="limits">Limitations</h2>
      <ul className="bul">
        <li>No cell layout, string wiring or bypass diodes. A fold changes which cells are shaded, and string mismatch could cost more than the geometric loss shown here.</li>
        <li>No electrical model, so no maximum-power-point behaviour or temperature effect beyond the placeholder factor.</li>
        <li>Cell efficiency (28%) and the temperature and ageing factors are unverified or placeholders.</li>
        <li>Sun directions are in the array frame, with no orbit or attitude. Orbit-average power is not calculated.</li>
        <li>No albedo or reflection between facets.</li>
      </ul>
    </Page>
  )
}
