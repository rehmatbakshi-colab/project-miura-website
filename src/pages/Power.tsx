import { Callout, DataTable, Eq, Page, type Col } from '../components/ui'
import { PowerHemisphereFigure, PowerPolarFigure, PowerSunFigure } from '../charts/Charts'
import { F, f2, f3 } from '../lib/facts'
import { power } from '../data'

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
