import { Link } from 'react-router-dom'
import LazyViewer from '../viewer/LazyViewer'
import { DataTable, Status, useTitle, type Col } from '../components/ui'
import { F, f1, f2, fmtInt } from '../lib/facts'
import type { ParamRow } from '../data'
import { BASELINE, SELECTED, design as design2, perfOf, signed, fix } from '../lib/designs'

const pr2 = perfOf('R2')!

type Row = { item: string; value: string; r2: string; status: ParamRow['status'] | 'NOT MET' | 'NOT DONE'; note: string }
const rows: Row[] = [
  { item: 'Stowed pack inside 100 × 100 × 30 mm', value: `${f2(F.pack.W)} × ${f2(F.pack.L)} × ${f2(F.pack.Hhw)} mm`, r2: `${SELECTED.W.toFixed(2)} × ${SELECTED.L.toFixed(2)} × ${SELECTED.H.toFixed(2)} mm`, status: 'CALCULATED', note: `Margins ${f2(F.margin.x)}, ${f2(F.margin.y)} and ${f1(F.margin.z)} mm. Tighter than typical dispenser tolerances, which are not assessed.` },
  { item: 'Thick-panel fold limit', value: `${f2(F.limit)}° (zero-thickness: 56°)`, r2: `${SELECTED.theta_lim.toFixed(2)}° (zero-thickness: 70°)`, status: 'CALCULATED', note: 'R1′ is set by a 0.10 mm land that is a placeholder; changing it by 0.02 mm moves the limit by about 2°. R2 also needs a revised hinge section (gap 0.75 mm, bevel 75°).' },
  { item: 'Deployed area', value: `${fmtInt(F.area)} mm²`, r2: `${fmtInt(SELECTED.A)} mm²`, status: 'NOT MET', note: `${f1(F.areaPct)}% of the 60,000 mm² target for R1′ and ${f1((100 * SELECTED.A) / 60000)}% for R2. Both were sized to fit the envelope.` },
  { item: 'Array mass', value: `${f1(F.massAl)} g of ${F.massBudget} g`, r2: `${SELECTED.mass.toFixed(1)} g`, status: 'PLACEHOLDER', note: 'Only the panel mass follows from geometry; hinge hardware and release allowances are placeholders.' },
  { item: 'Peak power, sun normal', value: `${f2(F.pIdeal)} W ideal, ${f2(F.pReal)} W realistic`, r2: `${pr2.P_flat_normal_ideal_W.toFixed(2)} W ideal, ${pr2.P_flat_normal_real_W.toFixed(2)} W realistic`, status: 'UNVERIFIED', note: `Cell efficiency 28% is unverified. With temperature and end-of-life placeholders: ${f2(F.pReal2)} W.` },
  { item: 'Drag modulation (open vs stowed)', value: `about ${f1(-F.openVsStowed['150'])}% shorter lifetime`, r2: `about ${f1(-pr2.drag.open_vs_stowed_pct_F150)}% shorter lifetime`, status: 'CALCULATED', note: `Tumbling, F10.7 = 150: ${f2(F.life('bus + array open flat'))} yr open against ${f2(F.life('bus + stowed array'))} yr stowed.` },
  { item: 'Structural analysis', value: 'none', r2: 'none', status: 'NOT DONE', note: 'The only finite-element work is for the earlier R0 reference design. R2 has the same gap.' },
  { item: 'Build, test or flight', value: 'none', r2: 'none', status: 'NOT DONE', note: 'A CAD solid model exists for both designs. No physical model, no hinge hardware, no test data.' },
]
const cols: Col<Row>[] = [
  { key: 'item', head: 'Question' }, { key: 'value', head: 'R1′ baseline' }, { key: 'r2', head: 'R2 candidate' },
  { key: 'status', head: 'Status', fmt: (v) => (v === 'NOT MET' || v === 'NOT DONE' ? <span className="badge" style={{ color: '#f08a7a' }}>{String(v).toLowerCase()}</span> : <Status s={v as ParamRow['status']} />) },
  { key: 'note', head: 'Note' },
]

export default function Home() {
  useTitle('Home')
  return (
    <>
      <section className="wrap pt-12 pb-10 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start">
        <div>
          <h1 className="tracking-[0.05em] whitespace-nowrap text-[clamp(1.9rem,3.4vw,2.75rem)]">PROJECT MIURA</h1>
          <p className="mt-3 text-[1.22rem] font-display leading-snug text-ink max-w-[30ch]">Investigating Multi-Functional Origami-Based Deployable Structures for CubeSat Applications.</p>
          <p className="mt-6 text-mute">An independent engineering study of one idea: a Miura-ori folded array on a 3U CubeSat that packs into a 100 × 100 × 30 mm envelope and opens in orbit. The study asks whether the same folding can also regulate power and manage drag.</p>
          <p className="text-mute">Those three functions are research objectives. This site reports how far calculation supports each one, and where it does not.</p>
          <p className="mt-6">
            <Link className="btn" to="/engineering">Engineering overview</Link>{' '}
            <a className="btn" href="#results">Current results</a>
          </p>
          <p className="mt-6 text-[.9rem] text-mute max-w-[44ch]">Baseline R1′: 4 × 8 facets, 25 × 30 mm, sector angle 56°, 1 mm panels. Optimised candidate R2: 7 × 9 facets, 18 × 27.5 mm, sector angle 70°. Concept study, calculation and CAD only.</p>
        </div>
        <div><LazyViewer height={440} variant="hero" initial="R2" /></div>
      </section>

      <section className="wrap" id="results">
        <h2 className="mt-8">Where the study stands</h2>
        <p>Eight questions, answered from the calculations and the CAD model in this repository, for the baseline R1′ and for the optimised candidate R2. Status tells you how far to trust each answer: <em>calculated</em> follows from the inputs, <em>placeholder</em> and <em>unverified</em> rest on numbers that still need a source.</p>
        <DataTable caption="Results for R1′ (baseline) and R2 (optimised candidate)" cols={cols} rows={rows} />
      </section>

      <section className="wrap">
        <h2 id="v2">Version 2.0: how much more area can it hold?</h2>
        <p>A search of about two million layouts found that R1′ is already close to the most area its hinge section allows: the best alternative with the same section gains {signed(design2('RA').area_vs_baseline_pct)}% physical area and loses solar-active area. A revised hinge section (0.75 mm gap, 75° bevel) lets the selected design R2 hold {signed(SELECTED.area_vs_baseline_pct)}% more physical area and {signed(SELECTED.active_vs_baseline_pct)}% more solar-active area than R1′ ({fmtInt(BASELINE.A)} to {fmtInt(SELECTED.A)} mm²), stowed in the same envelope. It is still about half of the 60,000 mm² target.</p>
        <p>The gain rests on a hinge section that has not been designed, on a land tolerance of about {fix(SELECTED.land_headroom_um_zero_margin, 0)} µm, and on a CAD model with no hinge hardware. No structural analysis or physical model supports it.</p>
        <p><Link className="btn" to="/compare">Baseline vs optimised design</Link>{' '}<Link className="btn" to="/optimisation">Design optimisation</Link></p>
      </section>

      <section className="wrap">
        <h2>Three functions, three different answers</h2>
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          <div className="border-t border-rule pt-4">
            <h3 className="mt-0">Compact deployment</h3>
            <p>Works on paper, and in CAD. A 166 × 134 mm flat array (R1′) folds to a 99.7 × 99.1 × 23.9 mm pack, and the larger R2 folds to 97.2 × 96.7 × 25.9 mm. Both fits depend on a fold limit that a placeholder land dimension controls, and nobody has yet shown how the pack travels from the dispenser envelope to its operating pose.</p>
            <p><Link to="/thick-panel">Thick-panel engineering</Link></p>
          </div>
          <div className="border-t border-rule pt-4">
            <h3 className="mt-0">Power regulation</h3>
            <p>Partial folding does not raise power. Averaged over sun directions, the folded R1′ array collects 98% to 49% of what the flat one does, falling as the fold deepens; it wins only for sun nearly edge-on. R2 has more power when open and loses more by folding.</p>
            <p><Link to="/power">Power analysis</Link></p>
          </div>
          <div className="border-t border-rule pt-4">
            <h3 className="mt-0">Orbital drag management</h3>
            <p>Real but small. Opening R1′ shortens a 500 km lifetime by about 10% (R2: about 15%), while attitude or solar activity changes it several times over. An array a third to a half of the target size cannot give a large lever.</p>
            <p><Link to="/drag">Orbital drag analysis</Link></p>
          </div>
        </div>
      </section>

      <section className="wrap">
        <h2 id="limits">What this study does not demonstrate</h2>
        <p>It does not show a working hinge, a manufactured panel, a cell layout, a deployment mechanism path, a structural margin for R1′ or R2, a tolerance-robust fit, or any measured result. R2 is the best design found by a stated rule on a fixed grid, not a proven optimum. The full list, with the reason for each, is in <Link to="/documentation#not-demonstrated">Documentation</Link>.</p>
      </section>

      <section className="wrap pb-16">
        <h2>Pages</h2>
        <ul className="plain grid gap-x-10 gap-y-3 md:grid-cols-2 max-w-[60rem]">
          <li><Link to="/geometry">Origami geometry</Link><br /><span className="text-mute text-[.94rem]">Vertex equations, crease angles, verified numerically.</span></li>
          <li><Link to="/thick-panel">Thick-panel engineering</Link><br /><span className="text-mute text-[.94rem]">Why 1 mm panels stop at {f2(F.limit)}° and what controls that.</span></li>
          <li><Link to="/cad">CAD development</Link><br /><span className="text-mute text-[.94rem]">The parametric solid model, its checks, its limits, and the downloads.</span></li>
          <li><Link to="/optimisation">Design optimisation</Link><br /><span className="text-mute text-[.94rem]">The design search, the Pareto set, and why R2 was chosen.</span></li>
          <li><Link to="/compare">Baseline vs optimised</Link><br /><span className="text-mute text-[.94rem]">R1′ and R2 folded side by side, with the numbers.</span></li>
          <li><Link to="/structure">Structural analysis</Link><br /><span className="text-mute text-[.94rem]">R0 reference results, clearly marked, and what R1′ and R2 still need.</span></li>
          <li><Link to="/documentation">Documentation</Link><br /><span className="text-mute text-[.94rem]">Parameter table, methods, references, open issues.</span></li>
          <li><Link to="/about">About</Link><br /><span className="text-mute text-[.94rem]">Scope, authorship and licence.</span></li>
        </ul>
      </section>
    </>
  )
}
