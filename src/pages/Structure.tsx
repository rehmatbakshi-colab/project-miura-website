import { Callout, DataTable, Page, type Col } from '../components/ui'
import { FeaFreqFigure } from '../charts/Charts'
import { fea } from '../data'

type HS = { k: number; f1_tip_held_coarse_Hz: number; f1_root_only_Hz: number; strip_stress_MPa: Record<string, number>; hinge_force_N: Record<string, number> }
const hs = fea.hinge_sensitivity as unknown as HS[]
type R = { k: number; tip: number; root: number; sx: number; sy: number; sz: number; fx: number; fy: number; fz: number }
const rows: R[] = hs.map((h) => ({ k: h.k, tip: h.f1_tip_held_coarse_Hz, root: h.f1_root_only_Hz, sx: h.strip_stress_MPa.X, sy: h.strip_stress_MPa.Y, sz: h.strip_stress_MPa.Z, fx: h.hinge_force_N.X, fy: h.hinge_force_N.Y, fz: h.hinge_force_N.Z }))
const cols: Col<R>[] = [
  { key: 'k', head: 'k', num: true }, { key: 'tip', head: 'f₁ tip held (Hz)', num: true, fmt: (v) => (+(v as number)).toFixed(1) }, { key: 'root', head: 'f₁ root only (Hz)', num: true, fmt: (v) => (+(v as number)).toFixed(1) },
  { key: 'sx', head: 'Strip stress X (MPa)', num: true, fmt: (v) => (+(v as number)).toFixed(1) }, { key: 'sy', head: 'Y', num: true, fmt: (v) => (+(v as number)).toFixed(1) }, { key: 'sz', head: 'Z', num: true, fmt: (v) => (+(v as number)).toFixed(1) },
  { key: 'fx', head: 'Hinge force X (N)', num: true, fmt: (v) => (+(v as number)).toFixed(1) }, { key: 'fy', head: 'Y', num: true, fmt: (v) => (+(v as number)).toFixed(1) }, { key: 'fz', head: 'Z', num: true, fmt: (v) => (+(v as number)).toFixed(1) },
]

export default function Structure() {
  return (
    <Page title="Structural analysis" lead={<>There is no structural analysis of R1′. The only finite-element results in this project belong to the earlier R0 design. They are shown here, labelled, because they show what kind of result a structural study would produce and where the sensitivities lie.</>}>
      <Callout title="These results are for R0, not R1′" kind="neg"><p style={{ margin: 0 }}>{fea.applies_to}</p></Callout>

      <h2 id="r0" className="mt-10">R0 reference results</h2>
      <p>Linear finite-element model of the R0 array in its stowed state, with the panels joined by bonded 1.5 mm hinge strips whose stiffness is scaled by a factor k. Fine-mesh first mode: <strong>{fea.fine_mesh_Hz['k=1']} Hz</strong> at k = 1 and {fea.fine_mesh_Hz['k=0.1']} Hz at k = 0.1. The first five fine-mesh modes at k = 1 are {fea.modes_fine_mesh_k1_Hz.join(', ')} Hz.</p>
      <FeaFreqFigure />
      <DataTable caption="R0 hinge-stiffness sweep (stress and force scaled by k)" cols={cols} rows={rows} />
      <h3>Caveats attached to these results</h3>
      <ul className="bul">
        {fea.notes.map((n) => <li key={n}>{n}</li>)}
        <li>The two boundary conditions differ by a factor of seven at k = 1 (175 Hz with the tip held, 23.9 Hz with the root only), so a single quoted "first mode" depends on how the array is held.</li>
      </ul>

      <h2 id="needed">What R1′ needs</h2>
      <ul className="bul">
        <li><strong>A finite-element model of R1′</strong>: 32 panels at 1 mm, real hinge stiffness, stowed and deployed configurations. The R0 numbers cannot be scaled to R1′ because panel thickness, facet size and stowed angle all changed.</li>
        <li><strong>A launch environment</strong> from the launch provider and dispenser. The R0 study used placeholder loads, and the 40 Hz minimum it checked against is a requirement its author had not seen. This study does not state a launch requirement.</li>
        <li><strong>A stowed load path</strong>: how the pack is held, preloaded and released. It decides whether the tip-held or root-only case applies, a factor of seven in frequency.</li>
        <li><strong>Deployed stiffness and attitude coupling</strong>: whether a 1 mm folded sheet is stiff enough to avoid interaction with the attitude-control loop.</li>
        <li><strong>Hinge strength and life</strong>: peak hinge force, fatigue over the number of fold cycles, and thermal cycling in orbit.</li>
        <li><strong>Contact and backlash</strong>: the linear model ignores gaps, clearances and preload, which matter most for a hinge with 0.5 mm gaps.</li>
      </ul>
      <p className="text-mute">Until these exist, no statement about R1′ strength, stiffness or survival under launch loads is supported.</p>
    </Page>
  )
}
