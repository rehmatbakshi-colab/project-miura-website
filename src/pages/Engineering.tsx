import { Link } from 'react-router-dom'
import { Callout, DataTable, KV, Page, Status, type Col } from '../components/ui'
import { MassFigure } from '../charts/Charts'
import { F, f1, f2, fmtInt } from '../lib/facts'
import type { ParamRow } from '../data'
import { SELECTED } from '../lib/designs'

type Cmp = { item: string; r0: string; r1: string; r2: string; why: string }
const cmp: Cmp[] = [
  { item: 'Facets (rows × columns)', r0: '8 × 8', r1: '4 × 8', r2: `${SELECTED.R} × ${SELECTED.C}`, why: 'Fewer, smaller facets so the pack fits the envelope.' },
  { item: 'Facet sides a × b', r0: '60 × 20 mm', r1: '25 × 30 mm', r2: `${SELECTED.a} × ${SELECTED.b} mm`, why: 'Chosen with the sector angle so the stowed pack is below 100 × 100 mm.' },
  { item: 'Panel thickness T', r0: '2 mm', r1: '1 mm', r2: '1 mm', why: 'Thinner panels shrink the stowed height.' },
  { item: 'Stowed fold angle θ', r0: '46.1° (Rev B; the FEA used 46.8°)', r1: `${f2(F.stow)}°`, r2: `${SELECTED.theta_stow.toFixed(2)}°`, why: 'Follows from the thick-panel limit minus a 0.5° margin.' },
  { item: 'Deployed area', r0: '63,670 mm²', r1: `${fmtInt(F.area)} mm²`, r2: `${fmtInt(SELECTED.A)} mm²`, why: 'Smaller array: the price paid for fitting the envelope. R2 recovers part of it.' },
  { item: 'Fits 100 × 100 × 30 mm', r0: 'no', r1: 'yes, by 0.30 mm in x', r2: `yes, by ${(100 - SELECTED.W).toFixed(2)} mm in x`, why: 'R0 was the original baseline and does not fit.' },
]
const cmpCols: Col<Cmp>[] = [{ key: 'item', head: 'Item' }, { key: 'r0', head: 'R0 (original)' }, { key: 'r1', head: 'R1′ (baseline)' }, { key: 'r2', head: 'R2 (optimised candidate)' }, { key: 'why', head: 'Reason for the change' }]

type Req = { req: string; target: string; r1: string; r2: string; verdict: string }
const reqs: Req[] = [
  { req: 'Stowed envelope', target: '100 × 100 × 30 mm', r1: `${f2(F.pack.W)} × ${f2(F.pack.L)} × ${f2(F.pack.Hhw)} mm`, r2: `${SELECTED.W.toFixed(2)} × ${SELECTED.L.toFixed(2)} × ${SELECTED.H.toFixed(2)} mm`, verdict: 'Met on paper, both' },
  { req: 'Deployed area', target: '60,000 mm²', r1: `${fmtInt(F.area)} mm² (${f1(F.areaPct)}%)`, r2: `${fmtInt(SELECTED.A)} mm² (${f1((100 * SELECTED.A) / 60000)}%)`, verdict: 'Not met, either' },
  { req: 'Array mass', target: '≤ 300 g', r1: `${f1(F.massAl)} g`, r2: `${SELECTED.mass.toFixed(1)} g`, verdict: 'Met, with placeholders' },
  { req: 'Satellite mass', target: '≤ 4 kg', r1: 'bus 3.7 kg + array 0.145 kg = 3.845 kg', r2: `bus 3.7 kg + array ${(SELECTED.mass / 1000).toFixed(3)} kg = ${(3.7 + SELECTED.mass / 1000).toFixed(3)} kg`, verdict: 'Met, bus mass assumed' },
]
const reqCols: Col<Req>[] = [{ key: 'req', head: 'Requirement' }, { key: 'target', head: 'Target', num: true }, { key: 'r1', head: 'R1′', num: true }, { key: 'r2', head: 'R2', num: true }, { key: 'verdict', head: 'Verdict' }]

type Tr = { fn: string; helps: string; hurts: string }
const tr: Tr[] = [
  { fn: 'Compact deployment', helps: 'Deeper fold gives a smaller pack.', hurts: 'Thick-panel limit caps the fold at 50.33° (R1′) or 65.19° (R2); the deeper the fold, the lower the power.' },
  { fn: 'Power regulation', helps: 'Folding sets a controllable power level.', hurts: 'Folding only ever lowers power for most sun angles, so it is a throttle, not a booster.' },
  { fn: 'Drag management', helps: 'Opening raises drag area by about 11% (stowed to open, tumbling).', hurts: 'The same opening is what the power function wants, so one array cannot be at both ends at once.' },
]
const trCols: Col<Tr>[] = [{ key: 'fn', head: 'Function' }, { key: 'helps', head: 'What folding offers' }, { key: 'hurts', head: 'What it costs' }]

export default function Engineering() {
  return (
    <Page title="Engineering overview" lead={<>The baseline design R1′, the optimised candidate R2, what they were asked to do, and how they compare with the original R0. Every number is from the scripts in this repository; <Link to="/documentation#parameters">the full parameter table</Link> carries a status for each.</>}>
      <h2 id="mission" className="mt-6">Mission and constraints</h2>
      <KV rows={[
        ['Satellite', '3U CubeSat, 100 × 100 × 340.5 mm, up to 4 kg', 'Requirement from the brief.'],
        ['Orbit', '500 km, sun-synchronous', 'Requirement from the brief.'],
        ['Stowed envelope for the array', '100 × 100 × 30 mm', 'Requirement. How the pack sits against the bus, and how it is released, is not designed.'],
        ['Wing attachment (drag model)', 'Root on the +X face', 'Assumption used in the drag analysis. The path from the stowed pack to this pose is undefined.'],
      ]} />

      <h2 id="baseline">Baseline R1′</h2>
      <p>R1′ is a Miura-ori pattern of 4 rows by 8 columns of parallelogram facets. Its folded form is a thick-panel stack, with hinge gaps and bevelled back faces so that the panels can fold flat without colliding.</p>
      <KV rows={[
        ['Facet sides a, b', '25 mm and 30 mm'], ['Sector angle α', '56°'],
        ['Panel thickness T', '1 mm', 'Placeholder'], ['Hinge gap g', '0.5 mm', 'Placeholder'],
        ['Back bevel β', '70° from the panel normal', 'Placeholder'], ['Top-edge land ℓ', '0.10 mm', 'Placeholder. Governs the fold limit.'],
        ['Stowing margin', '0.5° below the limit', 'Assumption'],
        ['Flat footprint', '165.81 × 133.98 mm'], ['Facet area', `${fmtInt(F.area)} mm²`],
      ]} />

      <h2 id="optimised">Optimised candidate R2</h2>
      <p>Version 2.0 searched for a design with more area in the same envelope. R2 is the design selected by a stated rule (<Link to="/optimisation#r2">why R2</Link>). It is a candidate, not a replacement: R1′ remains the baseline for every page that does not say otherwise.</p>
      <KV rows={[
        ['Facets', `${SELECTED.R} rows × ${SELECTED.C} columns = ${SELECTED.facets}`, 'R1′ has 32.'],
        ['Facet sides a, b', `${SELECTED.a} mm and ${SELECTED.b} mm`], ['Sector angle α', `${SELECTED.alpha}°`],
        ['Panel thickness T', `${SELECTED.T} mm`, 'Same as R1′. Placeholder.'],
        ['Hinge gap g', `${SELECTED.g} mm`, 'Revised (R1′: 0.5 mm). Not designed.'], ['Back bevel β', `${SELECTED.beta}° from the panel normal`, 'Revised (R1′: 70°). Not designed.'],
        ['Top-edge land ℓ', `${SELECTED.ell} mm`, 'Placeholder, as R1′.'], ['Flat footprint', `${SELECTED.flat.W.toFixed(1)} × ${SELECTED.flat.L.toFixed(1)} mm`], ['Facet area', `${fmtInt(SELECTED.A)} mm²`, `${SELECTED.area_vs_baseline_pct.toFixed(1)}% more than R1′.`],
      ]} />
      <p>The full comparison, with the CAD viewer, is on <Link to="/compare">Baseline vs optimised design</Link>.</p>

      <h2 id="requirements">Requirements against results</h2>
      <DataTable caption="R1′ and R2 against the brief" cols={reqCols} rows={reqs} />
      <Callout title="Shortfall" kind="neg"><p style={{ margin: 0 }}>R1′ delivers {f1(F.areaPct)}% of the target area. The 60,000 mm² target and the 100 × 100 × 30 mm envelope could not both be met with this pattern; R1′ keeps the envelope and gives up area. The area target is still open.</p></Callout>

      <h2 id="history">From R0 to R1′</h2>
      <p>The original baseline, R0, was an 8 × 8 array of 60 × 20 mm facets. The audit found that it does not fit the envelope once panel thickness is included. R1′ is the redesign adopted for this site. R0 results are kept in the repository for reference and labelled as R0 wherever they appear.</p>
      <DataTable caption="R0 and R1′ side by side" cols={cmpCols} rows={cmp} />

      <h2 id="mass">Mass</h2>
      <MassFigure />
      <p>With aluminium panels the array is {f1(F.massAl)} g; with FR4 it would be {f1(F.massFr4)} g. R2 weighs {f1(SELECTED.mass)} g. All are well under the 300 g budget, but most of the total is allowances that nobody has designed yet: {f1(55)} g for release, actuator and spring, and {f1(29.5)} g for crease hardware.</p>

      <h2 id="tradeoffs">Trade-offs between the three functions</h2>
      <DataTable caption="What folding does for each function" cols={trCols} rows={tr} />
      <p>The functions pull the array in different directions. A single fold angle cannot be both the smallest pack and the largest drag area, and the analysis so far suggests power and drag are best at opposite ends of the same range. Whether a controllable intermediate angle is worth its mechanism is an open question.</p>

      <h2 id="open">Open design questions</h2>
      <ul className="bul">
        <li>How the pack deploys from the 100 × 100 × 30 mm envelope to the wing pose used in the drag model.</li>
        <li>Whether a 0.30 mm clearance in x survives dispenser tolerances (not assessed).</li>
        <li>How 1 mm panels carry hinge knuckles; the hinge hardware mass is a placeholder.</li>
        <li>The land width ℓ: a +0.02 mm change costs about 2° of fold limit, and a +{(F.fit.ellRise * 1000).toFixed(1)} µm change is already enough to stop the pack fitting the 100 mm width (see <Link to="/thick-panel#pack">Thick-panel engineering</Link>).</li>
        <li>Whether to accept R2's revised hinge section (gap 0.75 mm, bevel 75°) to recover part of the area, or keep R1′'s section and look at a second wing. R2 holds {fmtInt(SELECTED.A)} mm², about half the target; no design found that fits the envelope reaches it.</li>
      </ul>
      <p className="text-[.9rem] text-mute">Status of each input: <Status s="PLACEHOLDER" /> <Status s="UNVERIFIED" /> <Status s="ASSUMPTION" /> <Status s={'CALCULATED' as ParamRow['status']} />. Definitions are in <Link to="/documentation#parameters">Documentation</Link>.</p>
    </Page>
  )
}
