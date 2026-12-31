import { Callout, DataTable, KV, Page, type Col } from '../components/ui'
import { F, f2, f3 } from '../lib/facts'
import { mass } from '../data'

type Step = { step: string; model: string; accept: string }
const steps: Step[] = [
  { step: '1. One facet', model: 'Panel with top land, back bevel and notches from the section on the thick-panel page.', accept: `Facet volume within 0.5% of ${mass.facet_volume_mm3.toFixed(1)} mm³; land and bevel dimensions match the section.` },
  { step: '2. One hinge', model: 'Knuckle, pin and end caps sized for a 1 mm panel; swept through the full fold range.', accept: 'No knuckle, pin or end-cap interference from 0° to the stow angle. Clearances recorded.' },
  { step: '3. Assembly', model: '4 × 8 array with the crease pattern, one driving dimension θ, hinges mated.', accept: 'Array extents match the vertex equations to 0.1 mm at θ = 0°, 25° and the stow angle.' },
  { step: '4. Interference sweep', model: 'Solid-body interference check from 0° upward.', accept: `First contact within 0.1° of ${f2(F.limit)}° at ℓ = 0.10 mm.` },
  { step: '5. Stowed pack', model: 'Bounding box at the stow angle.', accept: `Within 0.1 mm of ${f3(F.pack.W)} × ${f3(F.pack.L)} × ${f3(F.pack.H)} mm at ${f2(F.stow)}°.` },
  { step: '6. Mass properties', model: 'Mass, centre of mass and inertia with the chosen material.', accept: `Panel mass within 2% of ${mass.panels_Al_g.toFixed(1)} g (aluminium 6061).` },
]
const cols: Col<Step>[] = [{ key: 'step', head: 'Step' }, { key: 'model', head: 'What to build' }, { key: 'accept', head: 'Acceptance check' }]

export default function Cad() {
  return (
    <Page title="CAD development" lead={<>There is no CAD model of R1′. This page says what stands in for one today, what a CAD model must reproduce, and how a physical model could test the geometry cheaply.</>}>
      <Callout title="Status" kind="neg"><p style={{ margin: 0 }}>No solid model, drawing set or physical model exists for R1′. The earlier drawings (Rev C) describe the R0 reference design and have not been redone. Every dimension on this site comes from equations and scripts, none from a CAD tool.</p></Callout>

      <h2 id="stand-in" className="mt-10">What stands in for CAD</h2>
      <KV rows={[
        ['Vertex model', 'x, y, z of every vertex from the fold angle', 'Python and TypeScript, matched to within 1 × 10⁻³.'],
        ['Thick-panel section', 'Closed-form limit, with a 3-D contact scan as a cross-check', 'Agree within 0.01°.'],
        ['Viewer solids', 'Each facet built as a solid from the section (top, land, bevel, back)', 'Triangles generated in the browser. Illustrative: placeholder section.'],
        ['Mass', 'Facet volume × density, plus allowances', 'Only the panel part is geometric.'],
      ]} />
      <p>These are enough to size the array and find the fold limit, but they cannot check hinge hardware, contact between real knuckles, or whether a part can be made. A CAD model exists to check those things.</p>

      <h2 id="plan">Development plan</h2>
      <p>One driving parameter (θ) and the baseline values on the engineering overview fix the model. Each step has an acceptance check that the existing calculation already predicts, so a disagreement points to an error on one side or the other.</p>
      <DataTable caption="CAD development steps (planned, not started)" cols={cols} rows={steps} />
      <p>If CAD and equations disagree, the difference is a finding to record, not a number to adjust until it goes away.</p>

      <h2 id="physical">Physical model plan</h2>
      <p>The thick-panel limit depends only on the ratios T/g and ℓ/g, on the bevel β and on α. A model scaled up by ten times (T 10 mm, g 5 mm, ℓ 1 mm, β 70°) should therefore stop at the same fold angle as R1′, {f2(F.limit)}°, and can be made on an ordinary printer or mill. That tests the geometry model without needing 0.1 mm features. A scaled model cannot test the real land tolerance, hinge hardware or stiffness; those need parts at full size.</p>
      <ul className="bul">
        <li>Measure the fold angle at first contact with a protractor or photographed angle; compare with {f2(F.limit)}°.</li>
        <li>Repeat with the land changed in steps, to compare the measured trend with the land and gap chart.</li>
        <li>Record the failures: if panels bind before the predicted angle, the model is optimistic.</li>
      </ul>
      <p className="text-mute">Nothing in this plan has been done. No physical model has been built or measured.</p>
    </Page>
  )
}
